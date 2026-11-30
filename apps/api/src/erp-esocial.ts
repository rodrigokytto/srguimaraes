/**
 * eSocial da folha do ERP, por empresa e competência (item 19 da matriz):
 *
 * 1. prévia: S-1200, S-1210 e S-1299 gerados da folha FECHADA e validados nos XSD oficiais S-1.3;
 * 2. envio: assina cada evento com o A1 da empresa (cofre do item 10), valida de novo no XSD com a assinatura,
 *    monta o lote (validado no XSD do pacote de comunicação) e transmite ao webservice do ambiente escolhido em
 *    ESOCIAL_AMBIENTE (`restrita` ou `producao`);
 * 3. consulta: lê o retorno do processamento e guarda o recibo de cada evento aceito.
 *
 * Sem ESOCIAL_AMBIENTE, sem certificado ou com o cofre fora do ar: 503 com o motivo; nada é dado como enviado.
 * Protocolo, recibos, ocorrências e o lote assinado ficam no repositório de registros (`dados`), por tenant e empresa.
 * Só a folha fechada vira evento. Rubricas (S-1010) e lotação (S-1020) vêm da configuração gravada da empresa.
 */
import { createHash, randomUUID } from "node:crypto";
import { carregarCertificado, ErroCertificado } from "@plataforma/mod-documentos";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  type AmbienteEsocial,
  ClienteEsocial,
  ErroComunicacaoEsocial,
  lerAmbienteEsocial,
  type OcorrenciaEsocial,
  type TransporteEsocial,
  transporteHttps,
} from "./erp-esocial-ws.ts";
import {
  assinarEvento,
  type ConfigEventosEsocial,
  type EventoGerado,
  gerarEventosFolha,
  MAX_EVENTOS_LOTE,
  montarLote,
  VERSAO_LEIAUTE,
  validarXsd,
  XSD_LOTE_ENVIO,
} from "./erp-esocial-xml.ts";
import type { ServicoFolhaErp } from "./erp-folha.ts";
import { type CtxErp, criarRotaErp, type DepsBaseErp, ErroOperacaoErp, PERMISSOES_FOLHA } from "./erp-operacao-base.ts";
import type { ServicoTrilhaErp } from "./erp-trilha.ts";

const T = { config: "erp_esocial_config", envio: "erp_esocial_envio" } as const;
/** Transmitir em produção exige permissão própria, além da de folha. */
export const PERMISSOES_ESOCIAL_PRODUCAO = ["*", "rh.esocial.producao"];

export interface CertificadoAberto {
  chavePem: string;
  certificadoPem: string;
  titular: string;
  validoAte: string;
}

export interface DepsEsocialErp extends DepsBaseErp {
  folha: Pick<ServicoFolhaErp, "dadosEsocial">;
  /** ESOCIAL_AMBIENTE: `restrita` ou `producao`. Sem valor válido, a transmissão responde 503. */
  ambiente?: string;
  /** Arquivo e senha do A1 da empresa (cofre do fiscal, decifrado só no servidor). Null: sem certificado. */
  certificado?: (tenant: string, empresa: string) => Promise<{ pfx: Buffer; senha: string } | null>;
  /** Metadados do A1 para a tela (sem decifrar). */
  infoCertificado?: (
    tenant: string,
    empresa: string,
  ) => Promise<{ situacao: string; titular: string | null; validoAte: string | null }>;
  /** Abre o PKCS#12 (padrão: mod-documentos, que confere senha, chave e validade). */
  abrirCertificado?: (pfx: Buffer, senha: string, agora: Date) => CertificadoAberto;
  transporte?: TransporteEsocial;
  /** Autoridades extras para a cadeia TLS do governo (ESOCIAL_CA_PEM). */
  caExtra?: string;
  urls?: Partial<Record<AmbienteEsocial, { envio: string; consulta: string }>>;
}

export interface ConfigEsocialEmpresa extends ConfigEventosEsocial {
  /** Transmissor do lote; null = o próprio empregador (CNPJ do certificado e-CNPJ). */
  transmissor: { tpInsc: 1 | 2; nrInsc: string } | null;
  atualizadoPor: string;
  atualizadoEm: string;
}

type Etapa = "remuneracao" | "fechamento";
type SituacaoEvento = "assinado" | "enviado" | "aceito" | "rejeitado";
export type EstadoEnvio = "assinado" | "falha_envio" | "recusado" | "enviado" | "processado" | "processado_com_erros";

interface EventoEnvio {
  id: string;
  tipo: EventoGerado["tipo"];
  matricula: string | null;
  sha256: string;
  situacao: SituacaoEvento;
  recibo: string | null;
  cdResposta: number | null;
  descResposta: string | null;
  ocorrencias: OcorrenciaEsocial[];
}

export interface EnvioEsocial {
  id: string;
  empresaId: string;
  competencia: string;
  etapa: Etapa;
  ambiente: AmbienteEsocial;
  estado: EstadoEnvio;
  leiaute: string;
  validadoXsdEm: string;
  certificado: { titular: string; validoAte: string };
  loteXml: string;
  protocolo: string | null;
  retornoEnvio: {
    cdResposta: number;
    descResposta: string;
    dhRecepcao: string | null;
    ocorrencias: OcorrenciaEsocial[];
  } | null;
  retornoProcessamento: {
    cdResposta: number;
    descResposta: string;
    tempoEstimadoConclusao: number | null;
    ocorrencias: OcorrenciaEsocial[];
  } | null;
  eventos: EventoEnvio[];
  criadoEm: string;
  criadoPor: string;
  enviadoEm: string | null;
  consultadoEm: string | null;
  tentativas: number;
}

const codigo = (max: number) => z.string().trim().min(1).max(max).regex(/\S/);
const configEntrada = z.object({
  codLotacao: codigo(30),
  ideTabRubr: codigo(8),
  rubricas: z.object({ salario: codigo(30), comissao: codigo(30), inss: codigo(30), irrf: codigo(30) }),
  transmissor: z
    .object({ tpInsc: z.union([z.literal(1), z.literal(2)]), nrInsc: z.string().regex(/^\d{11}$|^\d{14}$/) })
    .nullable()
    .default(null),
});

const sha = (x: string) => createHash("sha256").update(x).digest("hex");

function abrirPadrao(pfx: Buffer, senha: string, agora: Date): CertificadoAberto {
  const c = carregarCertificado(pfx.toString("base64"), senha, agora);
  return {
    chavePem: c.chave,
    certificadoPem: c.certificado.toString(),
    titular: c.info.titular,
    validoAte: c.info.validoAte,
  };
}

/** Visão para a tela e para a API: sem o lote assinado (que tem CPF) e sem o certificado. */
function publico(e: EnvioEsocial) {
  const { loteXml: _lote, ...resto } = e;
  return {
    ...resto,
    totais: {
      eventos: e.eventos.length,
      aceitos: e.eventos.filter((x) => x.situacao === "aceito").length,
      rejeitados: e.eventos.filter((x) => x.situacao === "rejeitado").length,
    },
  };
}

export class ServicoEsocialErp {
  private d: DepsEsocialErp;
  private agora: () => Date;
  private trilha: ServicoTrilhaErp | null;
  constructor(d: DepsEsocialErp, trilha: ServicoTrilhaErp | null) {
    this.d = d;
    this.agora = d.agora ?? (() => new Date());
    this.trilha = trilha;
  }

  get ambiente(): AmbienteEsocial | null {
    return lerAmbienteEsocial(this.d.ambiente);
  }

  async config(tenant: string, empresa: string) {
    return this.d.repositorio.transacao(tenant, (tx) => tx.obter<ConfigEsocialEmpresa>(T.config, empresa, empresa));
  }

  async salvarConfig(tenant: string, empresa: string, autor: string, corpo: unknown) {
    const c = configEntrada.parse(corpo);
    const reg: ConfigEsocialEmpresa = { ...c, atualizadoPor: autor, atualizadoEm: this.agora().toISOString() };
    await this.d.repositorio.transacao(tenant, async (tx) => {
      await tx.salvar(T.config, empresa, empresa, reg);
      await this.trilha?.registrarNaTransacao(tx, empresa, autor, {
        modulo: "FOLHA",
        acao: "ESOCIAL_CONFIG_ALTERADA",
        entidade: "esocial_config",
        entidadeId: empresa,
        resumo: { codLotacao: c.codLotacao, ideTabRubr: c.ideTabRubr },
      });
    });
    return reg;
  }

  async situacao(tenant: string, empresa: string) {
    const config = await this.config(tenant, empresa);
    let certificado: { situacao: string; titular: string | null; validoAte: string | null } | null = null;
    try {
      certificado = this.d.infoCertificado ? await this.d.infoCertificado(tenant, empresa) : null;
    } catch {
      certificado = { situacao: "indisponivel", titular: null, validoAte: null };
    }
    return {
      leiaute: VERSAO_LEIAUTE,
      ambiente: this.ambiente,
      transmissaoConfigurada: !!this.ambiente && !!this.d.certificado,
      configurado: !!config,
      config,
      certificado,
    };
  }

  async envios(tenant: string, empresa: string, comp?: string) {
    const l = await this.d.repositorio.transacao(tenant, (tx) => tx.listar<EnvioEsocial>(T.envio, empresa));
    return l.filter((e) => !comp || e.competencia === comp).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  }

  /** Eventos da competência e validação no XSD (conteúdo; a assinatura entra no envio). */
  private async gerar(tenant: string, empresa: string, comp: string, tpAmb: 1 | 2, sequencia = 0) {
    const config = await this.config(tenant, empresa);
    if (!config)
      throw new ErroOperacaoErp(
        "Cadastre a configuração do eSocial da empresa (lotação do S-1020 e rubricas do S-1010) antes de gerar os eventos.",
        409,
      );
    const { folha, trabalhadores } = await this.d.folha.dadosEsocial(tenant, empresa, comp);
    const eventos = gerarEventosFolha(
      {
        competencia: comp,
        cnpjEmpregador: folha.cnpjEmpregador,
        dataPagamento: folha.dataPagamento,
        tpAmb,
        config,
        trabalhadores: trabalhadores.map((t) => ({
          cpf: t.cpf,
          matricula: t.linha.matricula,
          codCategoria: t.codCategoria,
          salarioBaseCentavos: t.linha.salarioBaseCentavos,
          comissaoCentavos: t.linha.comissaoCentavos,
          inssCentavos: t.linha.inssCentavos,
          irrfCentavos: t.linha.irrfCentavos,
          liquidoCentavos: t.linha.liquidoCentavos,
        })),
      },
      this.agora(),
      sequencia,
    );
    const validacao = await Promise.all(
      eventos.map(async (e) => ({ evento: e, ...(await validarXsd(e.xml, e.xsd, { semAssinatura: true })) })),
    );
    return { folha, config, eventos, validacao };
  }

  async previa(tenant: string, empresa: string, comp: string) {
    const g = await this.gerar(tenant, empresa, comp, this.ambiente === "producao" ? 1 : 2);
    const erros = g.validacao.flatMap((v) =>
      v.erros.map((m) => `${v.evento.tipo}${v.evento.matricula ? ` ${v.evento.matricula}` : ""}: ${m}`),
    );
    return {
      competencia: comp,
      leiaute: VERSAO_LEIAUTE,
      eventos: g.eventos.map((e) => ({ evento: e.tipo, id: e.id, matricula: e.matricula, xml: e.xml })),
      validacao: {
        xsdOk: erros.length === 0,
        erros,
        observacao:
          "Conteúdo validado nos XSD oficiais do eSocial; a assinatura com o A1 e a nova validação acontecem no envio.",
      },
      envios: (await this.envios(tenant, empresa, comp)).map(publico),
    };
  }

  private async abrirCertificado(tenant: string, empresa: string): Promise<CertificadoAberto> {
    if (!this.d.certificado) throw new ErroOperacaoErp("Cofre de certificados não ligado ao eSocial.", 503);
    let arquivo: { pfx: Buffer; senha: string } | null;
    try {
      arquivo = await this.d.certificado(tenant, empresa);
    } catch (e) {
      const status = (e as { status?: number }).status;
      throw new ErroOperacaoErp(
        status === 503
          ? (e as Error).message
          : "Cofre de certificados indisponível: o lote não foi assinado nem enviado.",
        503,
      );
    }
    if (!arquivo)
      throw new ErroOperacaoErp(
        "Sem certificado A1 da empresa no cofre (ERP > Fiscal > Certificado): nada foi assinado nem enviado.",
        503,
      );
    try {
      return (this.d.abrirCertificado ?? abrirPadrao)(arquivo.pfx, arquivo.senha, this.agora());
    } catch (e) {
      throw new ErroOperacaoErp(
        `Certificado A1 inutilizável: ${e instanceof ErroCertificado ? e.message : "não foi possível abri-lo."} Nada foi enviado.`,
        503,
      );
    }
  }

  private cliente(ambiente: AmbienteEsocial) {
    return new ClienteEsocial({
      ambiente,
      transporte: this.d.transporte ?? transporteHttps(this.d.caExtra),
      urls: this.d.urls?.[ambiente],
    });
  }

  /** Assina, valida, guarda e transmite. Reenvia antes os lotes que ficaram sem resposta (mesmos Ids). */
  async enviar(c: CtxErp, comp: string, etapa: Etapa) {
    const ambiente = this.ambiente;
    if (!ambiente)
      throw new ErroOperacaoErp(
        "Transmissão do eSocial não configurada: defina ESOCIAL_AMBIENTE=restrita ou producao no servidor. Nada foi enviado.",
        503,
      );
    if (ambiente === "producao" && !c.permissoes.some((p) => PERMISSOES_ESOCIAL_PRODUCAO.includes(p)))
      throw new ErroOperacaoErp("Transmitir ao eSocial em produção exige a permissão rh.esocial.producao.", 403);
    const cert = await this.abrirCertificado(c.tenant, c.empresa);
    const anteriores = (await this.envios(c.tenant, c.empresa, comp)).filter(
      (e) => e.etapa === etapa && e.ambiente === ambiente,
    );
    const pendentes = anteriores.filter((e) => e.estado === "falha_envio" || e.estado === "assinado");
    if (pendentes.length) return { envios: await Promise.all(pendentes.map((e) => this.transmitir(c, e, cert))) };
    const aguardando = anteriores.find((e) => e.estado === "enviado");
    if (aguardando)
      throw new ErroOperacaoErp(
        `Lote já transmitido (protocolo ${aguardando.protocolo}): consulte o retorno antes de enviar de novo.`,
        409,
      );
    const aceitos = new Set(
      anteriores.flatMap((e) =>
        e.eventos.filter((x) => x.situacao === "aceito").map((x) => `${x.tipo}:${x.matricula}`),
      ),
    );
    const g = await this.gerar(c.tenant, c.empresa, comp, ambiente === "producao" ? 1 : 2, anteriores.length * 1000);
    const reprovados = g.validacao.filter((v) => !v.valido);
    if (reprovados.length)
      throw new ErroOperacaoErp(
        `Eventos reprovados no XSD oficial: ${reprovados
          .flatMap((v) =>
            v.erros.map((m) => `${v.evento.tipo}${v.evento.matricula ? ` ${v.evento.matricula}` : ""}: ${m}`),
          )
          .slice(0, 5)
          .join(" | ")}. Nada foi enviado.`,
        422,
      );
    let escolhidos: EventoGerado[];
    if (etapa === "remuneracao") {
      escolhidos = g.eventos.filter((e) => e.tipo !== "S-1299" && !aceitos.has(`${e.tipo}:${e.matricula}`));
      if (!escolhidos.length)
        throw new ErroOperacaoErp("Todos os S-1200 e S-1210 desta competência já foram aceitos.", 409);
    } else {
      if (aceitos.has("S-1299:null")) throw new ErroOperacaoErp("O S-1299 desta competência já foi aceito.", 409);
      const remuneracao = (await this.envios(c.tenant, c.empresa, comp))
        .filter((e) => e.etapa === "remuneracao" && e.ambiente === ambiente)
        .flatMap((e) => e.eventos)
        .filter((x) => x.situacao === "aceito" && x.tipo === "S-1200");
      const faltam = g.eventos.filter(
        (e) => e.tipo === "S-1200" && !remuneracao.some((x) => x.matricula === e.matricula),
      );
      if (faltam.length)
        throw new ErroOperacaoErp(
          `Feche o período só depois de todos os S-1200 aceitos com recibo (faltam ${faltam.length}).`,
          409,
        );
      escolhidos = g.eventos.filter((e) => e.tipo === "S-1299");
    }
    const assinados: Array<{ e: EventoGerado; xml: string }> = [];
    for (const e of escolhidos) {
      const xml = assinarEvento(e.xml, cert);
      const v = await validarXsd(xml, e.xsd);
      if (!v.valido)
        throw new ErroOperacaoErp(
          `${e.tipo} reprovado no XSD depois de assinado: ${v.erros.slice(0, 3).join(" | ")}. Nada foi enviado.`,
          422,
        );
      assinados.push({ e, xml });
    }
    const config = g.config;
    const raiz = g.folha.cnpjEmpregador.slice(0, 8);
    const transmissor = config.transmissor ?? { tpInsc: 1 as const, nrInsc: g.folha.cnpjEmpregador };
    const agora = this.agora().toISOString();
    const novos: EnvioEsocial[] = [];
    for (let i = 0; i < assinados.length; i += MAX_EVENTOS_LOTE) {
      const parte = assinados.slice(i, i + MAX_EVENTOS_LOTE);
      const lote = montarLote({
        grupo: 3,
        empregador: raiz,
        transmissor,
        eventos: parte.map((a) => ({ id: a.e.id, xml: a.xml })),
      });
      const vl = await validarXsd(lote, XSD_LOTE_ENVIO);
      if (!vl.valido)
        throw new ErroOperacaoErp(`Lote reprovado no XSD de envio: ${vl.erros.slice(0, 3).join(" | ")}.`, 422);
      novos.push({
        id: `esoc-${randomUUID()}`,
        empresaId: c.empresa,
        competencia: comp,
        etapa,
        ambiente,
        estado: "assinado",
        leiaute: VERSAO_LEIAUTE,
        validadoXsdEm: agora,
        certificado: { titular: cert.titular, validoAte: cert.validoAte },
        loteXml: lote,
        protocolo: null,
        retornoEnvio: null,
        retornoProcessamento: null,
        eventos: parte.map((a) => ({
          id: a.e.id,
          tipo: a.e.tipo,
          matricula: a.e.matricula,
          sha256: sha(a.xml),
          situacao: "assinado",
          recibo: null,
          cdResposta: null,
          descResposta: null,
          ocorrencias: [],
        })),
        criadoEm: agora,
        criadoPor: c.autor,
        enviadoEm: null,
        consultadoEm: null,
        tentativas: 0,
      });
    }
    // Guarda o lote assinado antes de transmitir: se a conexão cair, o reenvio usa os mesmos Ids.
    await this.d.repositorio.transacao(c.tenant, async (tx) => {
      for (const e of novos) {
        await tx.salvar(T.envio, `${c.empresa}:${e.id}`, c.empresa, e);
        await this.trilha?.registrarNaTransacao(tx, c.empresa, c.autor, {
          modulo: "FOLHA",
          acao: "ESOCIAL_LOTE_ASSINADO",
          entidade: "esocial_envio",
          entidadeId: e.id,
          resumo: { competencia: comp, etapa, ambiente, eventos: e.eventos.length },
        });
      }
    });
    return { envios: await Promise.all(novos.map((e) => this.transmitir(c, e, cert))) };
  }

  private async salvar(c: CtxErp, e: EnvioEsocial, acao: string) {
    await this.d.repositorio.transacao(c.tenant, async (tx) => {
      await tx.salvar(T.envio, `${c.empresa}:${e.id}`, c.empresa, e);
      await this.trilha?.registrarNaTransacao(tx, c.empresa, c.autor, {
        modulo: "FOLHA",
        acao,
        entidade: "esocial_envio",
        entidadeId: e.id,
        resumo: { estado: e.estado, protocolo: e.protocolo, ambiente: e.ambiente },
      });
    });
  }

  private async transmitir(c: CtxErp, e: EnvioEsocial, cert: CertificadoAberto) {
    e.tentativas += 1;
    try {
      const r = await this.cliente(e.ambiente).enviarLote(e.loteXml, cert);
      e.retornoEnvio = {
        cdResposta: r.cdResposta,
        descResposta: r.descResposta,
        dhRecepcao: r.dhRecepcao,
        ocorrencias: r.ocorrencias,
      };
      // 201 = lote recebido; qualquer outro código é recusa do lote inteiro.
      if (r.cdResposta === 201 && r.protocolo) {
        e.estado = "enviado";
        e.protocolo = r.protocolo;
        e.enviadoEm = this.agora().toISOString();
        for (const x of e.eventos) x.situacao = "enviado";
      } else e.estado = "recusado";
    } catch (erro) {
      if (!(erro instanceof ErroComunicacaoEsocial)) throw erro;
      e.estado = "falha_envio";
      e.retornoEnvio = { cdResposta: 0, descResposta: erro.message, dhRecepcao: null, ocorrencias: [] };
    }
    await this.salvar(c, e, `ESOCIAL_LOTE_${e.estado.toUpperCase()}`);
    return publico(e);
  }

  async consultar(c: CtxErp, id: string) {
    const e = await this.d.repositorio.transacao(c.tenant, (tx) =>
      tx.obter<EnvioEsocial>(T.envio, `${c.empresa}:${id}`, c.empresa),
    );
    if (!e) throw new ErroOperacaoErp("Envio do eSocial não encontrado.", 404);
    if (!e.protocolo) throw new ErroOperacaoErp("Este lote não tem protocolo: não foi recebido pelo eSocial.", 409);
    if (e.ambiente === "producao" && !c.permissoes.some((p) => PERMISSOES_ESOCIAL_PRODUCAO.includes(p)))
      throw new ErroOperacaoErp("Consultar lote de produção exige a permissão rh.esocial.producao.", 403);
    const cert = await this.abrirCertificado(c.tenant, c.empresa);
    let r: Awaited<ReturnType<ClienteEsocial["consultarLote"]>>;
    try {
      r = await this.cliente(e.ambiente).consultarLote(e.protocolo, cert);
    } catch (erro) {
      if (erro instanceof ErroComunicacaoEsocial)
        throw new ErroOperacaoErp(`${erro.message} O lote continua aguardando retorno.`, 502);
      throw erro;
    }
    e.consultadoEm = this.agora().toISOString();
    e.retornoProcessamento = {
      cdResposta: r.cdResposta,
      descResposta: r.descResposta,
      tempoEstimadoConclusao: r.tempoEstimadoConclusao,
      ocorrencias: r.ocorrencias,
    };
    // 101 = aguardando processamento; 201 = processado; outro código = lote recusado no processamento.
    if (r.cdResposta === 201) {
      for (const x of e.eventos) {
        const ret = r.eventos.find((y) => y.id === x.id);
        if (!ret) continue;
        x.cdResposta = ret.cdResposta;
        x.descResposta = ret.descResposta;
        x.ocorrencias = ret.ocorrencias;
        // 201 = sucesso; 202 = sucesso com advertência. Recibo só se o governo devolveu.
        const aceito = (ret.cdResposta === 201 || ret.cdResposta === 202) && !!ret.recibo;
        x.situacao = aceito ? "aceito" : "rejeitado";
        x.recibo = aceito ? ret.recibo : null;
      }
      e.estado = e.eventos.every((x) => x.situacao === "aceito") ? "processado" : "processado_com_erros";
    } else if (r.cdResposta !== 101) {
      e.estado = "processado_com_erros";
      for (const x of e.eventos) if (x.situacao === "enviado") x.situacao = "rejeitado";
    }
    await this.salvar(c, e, "ESOCIAL_RETORNO_CONSULTADO");
    return publico(e);
  }
}

export async function registrarEsocialErp(app: FastifyInstance, deps: DepsEsocialErp, trilha: ServicoTrilhaErp | null) {
  const servico = new ServicoEsocialErp(deps, trilha);
  const rota = criarRotaErp(deps, PERMISSOES_FOLHA);
  const P = "/api/admin/erp/esocial";
  const comp = (req: { params: unknown }) => {
    const c = String((req.params as { competencia: string }).competencia);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(c)) throw new ErroOperacaoErp("Competência no formato AAAA-MM.");
    return c;
  };
  app.get(
    `${P}/situacao`,
    rota(false, async (c) => ({ ok: true, ...(await servico.situacao(c.tenant, c.empresa)) })),
  );
  app.put(
    `${P}/config`,
    rota(true, async (c, req) => ({
      ok: true,
      config: await servico.salvarConfig(c.tenant, c.empresa, c.autor, req.body),
    })),
  );
  // Prévia no mesmo endereço que a folha já usava: eventos gerados e validados no XSD, mais os envios da competência.
  app.get(
    "/api/admin/erp/folha/competencias/:competencia/esocial",
    rota(false, async (c, req) => ({ ok: true, ...(await servico.previa(c.tenant, c.empresa, comp(req))) })),
  );
  app.get(
    `${P}/competencias/:competencia`,
    rota(false, async (c, req) => ({
      ok: true,
      envios: (await servico.envios(c.tenant, c.empresa, comp(req))).map(publico),
    })),
  );
  app.post(
    `${P}/competencias/:competencia/enviar`,
    rota(true, async (c, req, reply) => {
      const { etapa } = z
        .object({ etapa: z.enum(["remuneracao", "fechamento"]).default("remuneracao") })
        .parse(req.body ?? {});
      const r = await servico.enviar(c, comp(req), etapa);
      const estados = r.envios.map((e) => e.estado);
      const ok = estados.every((s) => s === "enviado");
      return reply.code(ok ? 202 : estados.includes("falha_envio") ? 502 : 422).send({
        ok,
        ...r,
        ...(ok
          ? {}
          : {
              erro: estados.includes("falha_envio")
                ? "Sem resposta do eSocial: o lote assinado ficou guardado e será reenviado com os mesmos Ids."
                : "O eSocial recusou o lote: veja as ocorrências.",
            }),
      });
    }),
  );
  app.post(
    `${P}/envios/:id/consultar`,
    rota(true, async (c, req) => {
      const id = String((req.params as { id: string }).id);
      if (!/^esoc-[0-9a-f-]{36}$/.test(id)) throw new ErroOperacaoErp("Envio do eSocial não encontrado.", 404);
      return { ok: true, envio: await servico.consultar(c, id) };
    }),
  );
  return servico;
}
