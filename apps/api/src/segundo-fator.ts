import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { criarCofre } from "./avisos-equipe.ts";
import type { Usuario } from "./usuarios-tipos.ts";

export type ContextoSegundoFator = { tenant: string; site: string; usuarioId: string; versao: number };
type RegistroFator = {
  site: string;
  usuarioId: string;
  ativo: boolean;
  pendenteCifrado: string | null;
  pendenteAte: number;
  segredoCifrado: string | null;
  ultimoPasso: number;
  hashesRecuperacao: string[];
  falhas: number;
  falhasDesde: number;
  bloqueadoAte: number;
};

/** HOTP usado no passo temporal do RFC6238. Oito dígitos apenas para conferir os vetores oficiais. */
export function codigoTemporal(segredo: Uint8Array, passo: number, digitos: 6 | 8 = 6): string {
  const contador = Buffer.alloc(8);
  contador.writeBigUInt64BE(BigInt(passo));
  const mac = createHmac("sha1", segredo).update(contador).digest();
  const pos = mac[mac.length - 1]! & 15;
  const numero = mac.readUInt32BE(pos) & 0x7fff_ffff;
  return String(numero % 10 ** digitos).padStart(digitos, "0");
}
function base32(bytes: Uint8Array): string {
  const alfabeto = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0,
    valor = 0,
    texto = "";
  for (const byte of bytes) {
    valor = (valor << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      texto += alfabeto[(valor >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits) texto += alfabeto[(valor << (5 - bits)) & 31];
  return texto;
}
const hash = (codigo: string) => createHash("sha256").update(codigo).digest("hex");
const igual = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const JANELA = 15 * 60_000;

export class ServicoSegundoFator {
  private readonly repo: RepositorioRegistros;
  private readonly segredo: string | undefined;
  private readonly agora: () => number;
  readonly disponivel: boolean;
  constructor(c: {
    repositorio: RepositorioRegistros;
    segredo?: string;
    permitirMemoria?: boolean;
    agora?: () => number;
  }) {
    this.repo = c.repositorio;
    this.segredo = c.segredo && c.segredo.length >= 32 ? c.segredo : undefined;
    this.agora = c.agora ?? Date.now;
    this.disponivel = !!this.segredo && (c.repositorio.modo === "postgres" || c.permitirMemoria === true);
  }
  private cofre(c: ContextoSegundoFator) {
    return criarCofre(this.segredo, `segundo-fator:${c.tenant}:${c.site}:${c.usuarioId}`);
  }
  private async conta(tx: TransacaoRegistros, c: ContextoSegundoFator) {
    const u = await tx.obter<Usuario>("usuario", c.usuarioId);
    if (!u || u.site !== c.site || !u.ativo || u.versao !== c.versao) throw Error("Sessão não está mais vigente.");
    return u;
  }
  private vazio(c: ContextoSegundoFator): RegistroFator {
    return {
      site: c.site,
      usuarioId: c.usuarioId,
      ativo: false,
      pendenteCifrado: null,
      pendenteAte: 0,
      segredoCifrado: null,
      ultimoPasso: -1,
      hashesRecuperacao: [],
      falhas: 0,
      falhasDesde: 0,
      bloqueadoAte: 0,
    };
  }
  private async ler(tx: TransacaoRegistros, c: ContextoSegundoFator) {
    const r = await tx.obter<RegistroFator>("segundo_fator", c.usuarioId);
    if (r && (r.site !== c.site || r.usuarioId !== c.usuarioId)) throw Error("Proteção indisponível neste contexto.");
    if (r && !r.ativo && r.pendenteCifrado && r.pendenteAte <= this.agora()) {
      r.pendenteCifrado = null;
      r.pendenteAte = 0;
      await tx.salvar("segundo_fator", c.usuarioId, null, r);
    }
    return r ?? this.vazio(c);
  }
  private async auditar(tx: TransacaoRegistros, c: ContextoSegundoFator, acao: string) {
    await tx.salvar("auditoria", randomUUID(), null, {
      ator: c.usuarioId,
      acao,
      alvo: c.usuarioId,
      em: new Date(this.agora()).toISOString(),
    });
  }
  private async revogar(tx: TransacaoRegistros, c: ContextoSegundoFator) {
    const u = await this.conta(tx, c);
    await tx.salvar("usuario", u.id, null, { ...u, versao: u.versao + 1 });
    return u.versao + 1;
  }
  private liberarJanela(r: RegistroFator) {
    if (this.agora() - r.falhasDesde >= JANELA && r.bloqueadoAte <= this.agora()) {
      r.falhas = 0;
      r.falhasDesde = this.agora();
      r.bloqueadoAte = 0;
    }
  }
  private falhou(r: RegistroFator) {
    this.liberarJanela(r);
    if (!r.falhas) r.falhasDesde = this.agora();
    r.falhas++;
    if (r.falhas >= 5) r.bloqueadoAte = this.agora() + JANELA;
  }
  private passo(c: ContextoSegundoFator, r: RegistroFator, codigo: string, cifrado: string | null): number | null {
    if (!this.disponivel || !cifrado || !/^\d{6}$/.test(codigo)) return null;
    const segredo = Buffer.from(this.cofre(c).decifrar(cifrado), "hex");
    const atual = Math.floor(this.agora() / 30_000);
    for (const p of [atual + 1, atual, atual - 1])
      if (p > r.ultimoPasso && p >= 0 && igual(codigoTemporal(segredo, p), codigo)) return p;
    return null;
  }
  /** Retorna só estado explícito; não devolve preparação, hashes nem texto cifrado. */
  async estado(c: ContextoSegundoFator) {
    return this.repo.transacao(c.tenant, async (tx) => {
      await this.conta(tx, c);
      const r = await this.ler(tx, c);
      return {
        disponivel: this.disponivel,
        ativo: r.ativo,
        recuperacoesRestantes: r.ativo ? r.hashesRecuperacao.length : 0,
      };
    });
  }
  async confirmarSenhaAtual(c: ContextoSegundoFator, correta: boolean) {
    return this.repo.transacao(c.tenant, async (tx) => {
      await this.conta(tx, c);
      const r = await this.ler(tx, c);
      this.liberarJanela(r);
      if (r.bloqueadoAte > this.agora()) return false;
      if (!correta) {
        this.falhou(r);
        await tx.salvar("segundo_fator", c.usuarioId, null, r);
      }
      return correta;
    });
  }
  /** O chamador deve confirmar a senha atual; esta função revalida a versão antes de gravar. */
  async preparar(c: ContextoSegundoFator, forcar = false) {
    if (!this.disponivel) throw Error("Proteção em duas etapas indisponível. Fale com o administrador.");
    return this.repo.transacao(c.tenant, async (tx) => {
      await this.conta(tx, c);
      const r = await this.ler(tx, c);
      if (r.ativo && !forcar) throw Error("Desative a proteção atual com seu segundo fator antes de configurar outra.");
      if (r.bloqueadoAte > this.agora()) throw Error("Muitas tentativas. Aguarde 15 minutos.");
      const chave = randomBytes(20);
      const atualizado = {
        ...r,
        pendenteCifrado: this.cofre(c).cifrar(chave.toString("hex")),
        pendenteAte: this.agora() + 10 * 60_000,
      };
      await tx.salvar("segundo_fator", c.usuarioId, null, atualizado);
      await this.auditar(tx, c, "usuario.segundo_fator.preparado");
      const chaveBase32 = base32(chave);
      const emissor = encodeURIComponent("Casa Nova");
      const conta = encodeURIComponent(c.usuarioId);
      const uri = `otpauth://totp/${emissor}:${conta}?secret=${chaveBase32}&issuer=${emissor}&algorithm=SHA1&digits=6&period=30`;
      return { chave: chaveBase32, uri, expiraEm: atualizado.pendenteAte };
    });
  }
  async confirmar(c: ContextoSegundoFator, codigo: string) {
    if (!this.disponivel) throw Error("Proteção em duas etapas indisponível.");
    const resultado = await this.repo.transacao(c.tenant, async (tx) => {
      await this.conta(tx, c);
      const r = await this.ler(tx, c);
      this.liberarJanela(r);
      if (r.ativo || r.pendenteAte <= this.agora() || r.bloqueadoAte > this.agora()) return null;
      const passo = this.passo(c, r, codigo, r.pendenteCifrado);
      if (passo === null) {
        this.falhou(r);
        await tx.salvar("segundo_fator", c.usuarioId, null, r);
        return null;
      }
      const codigosRecuperacao = Array.from({ length: 10 }, () => randomBytes(10).toString("hex"));
      await tx.salvar("segundo_fator", c.usuarioId, null, {
        ...r,
        ativo: true,
        segredoCifrado: r.pendenteCifrado,
        pendenteCifrado: null,
        pendenteAte: 0,
        ultimoPasso: passo,
        hashesRecuperacao: codigosRecuperacao.map(hash),
        falhas: 0,
        falhasDesde: 0,
        bloqueadoAte: 0,
      });
      const versao = await this.revogar(tx, c);
      await this.auditar(tx, c, "usuario.segundo_fator.ativado");
      return { versao, codigosRecuperacao };
    });
    // Contadores precisam de commit antes do erro; lançar dentro da transação os apagaria.
    if (!resultado) throw Error("Não foi possível confirmar. Confira o código, o prazo e tente novamente mais tarde.");
    return resultado;
  }
  private consumir(c: ContextoSegundoFator, r: RegistroFator, codigo: string): "temporal" | "recuperacao" | null {
    if (!this.disponivel) return null;
    const passo = this.passo(c, r, codigo, r.segredoCifrado);
    if (passo !== null) {
      r.ultimoPasso = passo;
      return "temporal";
    }
    const normalizado = codigo.trim().replace(/\s/g, "").toLowerCase();
    if (!/^[0-9a-f]{20}$/.test(normalizado)) return null;
    const indice = r.hashesRecuperacao.findIndex((h) => igual(h, hash(normalizado)));
    if (indice < 0) return null;
    r.hashesRecuperacao.splice(indice, 1);
    return "recuperacao";
  }
  async verificarEntrada(tenant: string, site: string, usuarioId: string, versao: number, codigo?: string) {
    const c = { tenant, site, usuarioId, versao };
    try {
      return await this.repo.transacao(tenant, async (tx) => {
        await this.conta(tx, c);
        const r = await this.ler(tx, c);
        if (!r.ativo) return true;
        this.liberarJanela(r);
        if (r.bloqueadoAte > this.agora() || !this.disponivel) return false;
        let usado: ReturnType<typeof this.consumir> = null;
        try {
          usado = this.consumir(c, r, codigo ?? "");
        } catch {
          return false;
        }
        if (!usado) this.falhou(r);
        else {
          r.falhas = 0;
          r.falhasDesde = 0;
          r.bloqueadoAte = 0;
        }
        await tx.salvar("segundo_fator", usuarioId, null, r);
        if (usado === "recuperacao") await this.auditar(tx, c, "usuario.segundo_fator.recuperacao_usada");
        return !!usado;
      });
    } catch {
      return false;
    }
  }
  async desativar(c: ContextoSegundoFator, codigo: string) {
    if (!this.disponivel) throw Error("Proteção em duas etapas indisponível.");
    const resultado = await this.repo.transacao(c.tenant, async (tx) => {
      await this.conta(tx, c);
      const r = await this.ler(tx, c);
      this.liberarJanela(r);
      if (!r.ativo || r.bloqueadoAte > this.agora()) return null;
      let usado: ReturnType<typeof this.consumir> = null;
      try {
        usado = this.consumir(c, r, codigo);
      } catch {
        return null;
      }
      if (!usado) {
        this.falhou(r);
        await tx.salvar("segundo_fator", c.usuarioId, null, r);
        return null;
      }
      await tx.salvar("segundo_fator", c.usuarioId, null, this.vazio(c));
      const versao = await this.revogar(tx, c);
      await this.auditar(tx, c, "usuario.segundo_fator.desativado");
      return { versao };
    });
    if (!resultado) throw Error("Não foi possível desativar. Confira o código ou aguarde o período de bloqueio.");
    return resultado;
  }
}
