import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import { ErroColetaAdiada } from "./coletas.ts";

const ORIGEM = "https://minhareceita.org/";
const texto = z.string().trim().max(200);
const bruto = z
  .object({
    cnpj: z.string().regex(/^[A-Z0-9]{12}\d{2}$/),
    razao_social: texto.min(2),
    nome_fantasia: texto.nullish(),
    codigo_municipio_ibge: z.literal(5107958),
    uf: z.literal("MT"),
    municipio: texto,
    bairro: texto.nullish(),
    cnae_fiscal: z.number().int().positive(),
    cnae_fiscal_descricao: texto,
    situacao_cadastral: z.number().int().min(1).max(8),
    data_inicio_atividade: z.string().date().nullable(),
    porte: z.union([z.string(), z.number()]).nullish(),
    capital_social: z.number().nullish(),
    logradouro: texto.nullish(),
    numero: z.string().nullish(),
    cep: z.string().nullish(),
    cnaes_secundarios: z
      .array(
        z.object({
          codigo: z.number().int(),
          descricao: z.string(),
        }),
      )
      .nullish(),
    qsa: z.array(z.record(z.string(), z.unknown())).nullish(),
  })
  .passthrough();
function validarCnpj(cnpj: string) {
  if (/^(\d)\1+$/.test(cnpj)) return false;
  const digito = (n: number) => {
    let soma = 0,
      peso = n - 7;
    for (let i = 0; i < n; i++) {
      soma += (cnpj.charCodeAt(i) - 48) * peso;
      peso = --peso < 2 ? 9 : peso;
    }
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  return digito(12) === Number(cnpj[12]) && digito(13) === Number(cnpj[13]);
}
export function normalizarEmpresaPublica(valor: unknown, dataBase: string, agora: Date) {
  const d = bruto.parse(valor);
  if (!validarCnpj(d.cnpj)) throw Error("Cadastro incompatível.");
  const data = z.string().date().parse(dataBase);
  if (Date.parse(data) > +agora || (d.data_inicio_atividade && Date.parse(d.data_inicio_atividade) > +agora))
    throw Error("Data incompatível.");
  const porteFormatado =
    typeof d.porte === "string"
      ? d.porte
      : d.porte === 1
        ? "Microempresa (ME)"
        : d.porte === 3
          ? "Empresa de Pequeno Porte (EPP)"
          : d.porte === 5
            ? "Demais (Médio / Grande Porte)"
            : "Demais";
  const qsaPublico = (d.qsa ?? [])
    .filter((s) => s && typeof s.nome_socio === "string")
    .map((s) => ({
      nomeSocio: String(s.nome_socio),
      qualificacao: typeof s.qualificacao_socio === "string" ? s.qualificacao_socio : "Sócio / Administrador",
      faixaEtaria: typeof s.faixa_etaria === "string" ? s.faixa_etaria : "Não informada",
    }));
  return {
    cnpj: d.cnpj,
    nome: d.nome_fantasia || d.razao_social,
    razaoSocial: d.razao_social,
    municipio: "Tangará da Serra",
    codigoIbge: 5107958,
    bairro: d.bairro || "Não informado",
    cnae: d.cnae_fiscal,
    atividade: d.cnae_fiscal_descricao,
    situacao: d.situacao_cadastral,
    abertura: d.data_inicio_atividade,
    dataBase: data,
    observadoEm: agora.toISOString(),
    fonte: ORIGEM,
    url: `${ORIGEM}${d.cnpj}`,
    porte: porteFormatado,
    capitalSocial: typeof d.capital_social === "number" && Number.isFinite(d.capital_social) ? d.capital_social : 0,
    logradouro: d.logradouro ? String(d.logradouro) : undefined,
    numero: d.numero ? String(d.numero) : undefined,
    cep: d.cep ? String(d.cep) : undefined,
    qsa: qsaPublico.length > 0 ? qsaPublico : undefined,
    cnaesSecundarios: (d.cnaes_secundarios ?? []).map((c) => ({
      codigo: c.codigo,
      descricao: c.descricao,
    })),
  };
}
export type EmpresaPublica = ReturnType<typeof normalizarEmpresaPublica>;
type Decisao = { suprimida: boolean; ator: string; motivo: string; em: string };
type Cobertura = {
  estado: "sem_coleta" | "executando" | "parcial" | "concluida" | "falha";
  concluida: boolean;
  cursor?: string;
  dataBase?: string;
  iniciadaEm?: string;
  concluidaEm?: string;
  tentativaEm?: string;
  retomarEm?: string;
  paginas: number;
  recebidos: number;
  detalhe?: string;
  posse?: string;
  cursores?: string[];
};
class ErroFonte extends Error {
  readonly retomarEm: string;
  readonly status: number;
  constructor(retomarEm: string, status: number) {
    super("Fonte indisponível.");
    this.retomarEm = retomarEm;
    this.status = status;
  }
}
const vazia = (): Cobertura => ({ estado: "sem_coleta", concluida: false, paginas: 0, recebidos: 0 });
export class EmpresasTga {
  private repo: RepositorioRegistros;
  private requisitar: typeof fetch;
  private agora: () => Date;
  constructor(repo: RepositorioRegistros, requisitar: typeof fetch = fetch, agora: () => Date = () => new Date()) {
    this.repo = repo;
    this.requisitar = requisitar;
    this.agora = agora;
  }
  async consultar(t: string, e: string) {
    return this.repo.transacao(t, async (tx) => {
      const cobertura = (await tx.obter<Cobertura>("prospeccao_execucao", e, e)) ?? vazia();
      const decisoes = await tx.listar<Decisao & { cnpj: string }>("prospeccao_decisao", e);
      const decisoesPorCnpj = new Map(decisoes.map((d) => [d.cnpj, d.suprimida]));
      const empresas = (await tx.listar<EmpresaPublica>("empresa_publica", e))
        .map((x) => ({
          ...x,
          suprimida: decisoesPorCnpj.get(x.cnpj) ?? false,
          defasada: +this.agora() - Date.parse(x.dataBase) > 62 * 86400000,
        }))
        .sort((a, b) => a.nome.localeCompare(b.nome));
      const { cursor: _, posse: __, cursores: ___, ...visivel } = cobertura;
      return {
        empresas,
        cobertura: visivel,
        aviso:
          "Cadastro empresarial público não comprova interesse, vínculo de cliente ou autorização de contato. Cobertura da fonte, não censo de moradores.",
      };
    });
  }
  async decidir(t: string, e: string, cnpj: string, suprimida: boolean, ator: string, motivo: string) {
    if (!motivo.trim() || motivo.length > 300) throw Error("Informe um motivo de até 300 caracteres.");
    return this.repo.transacao(t, async (tx) => {
      if (!(await tx.obter("empresa_publica", `${e}:${cnpj}`, e))) throw Error("Empresa não encontrada.");
      const d = { cnpj, suprimida, ator, motivo: motivo.trim(), em: this.agora().toISOString() };
      await tx.salvar("prospeccao_decisao", `${e}:${cnpj}`, e, d);
      await tx.salvar("prospeccao_auditoria", `${e}:${randomUUID()}`, e, d);
      return { ok: true };
    });
  }
  private async ler(url: URL) {
    const r = await this.requisitar(url, {
      headers: { accept: "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    if (!r.ok) {
      const espera = r.headers.get("retry-after") ?? "";
      const ms = /^\d+$/.test(espera) ? Number(espera) * 1000 : Date.parse(espera) - +this.agora();
      throw new ErroFonte(
        new Date(
          +this.agora() +
            Math.max(
              3600000,
              Number.isFinite(ms) && ms > 0 ? Math.min(ms, 31536000000) : r.status === 429 ? 86_400_000 : 0,
            ),
        ).toISOString(),
        r.status,
      );
    }
    const leitor = r.body?.getReader();
    if (!leitor) throw Error("corpo");
    const partes: Uint8Array[] = [];
    let tamanho = 0;
    try {
      while (true) {
        const { done, value } = await leitor.read();
        if (done) break;
        tamanho += value.byteLength;
        if (tamanho > 4_000_000) throw Error("limite de corpo");
        partes.push(value);
      }
    } finally {
      await leitor.cancel();
    }
    return JSON.parse(Buffer.concat(partes).toString("utf8")) as unknown;
  }
  async coletar(t: string, e: string, ator: string, maxPaginas = 4) {
    if (!Number.isInteger(maxPaginas) || maxPaginas < 1 || maxPaginas > 4) throw Error("Limite inválido.");
    const posse = randomUUID(),
      inicio = this.agora().toISOString();
    let estado = await this.repo.transacao(t, async (tx) => {
      const a = (await tx.obter<Cobertura>("prospeccao_execucao", e, e)) ?? vazia();
      if (a.retomarEm && Date.parse(a.retomarEm) > +this.agora())
        throw Error("Fonte em espera. Confira a próxima tentativa.");
      if (a.posse && a.tentativaEm && +this.agora() - Date.parse(a.tentativaEm) < 600000)
        throw Error("Coleta já em execução.");
      const n = {
        ...(a.concluida ? vazia() : a),
        estado: "executando" as const,
        posse,
        tentativaEm: inicio,
        iniciadaEm: a.concluida || !a.iniciadaEm ? inicio : a.iniciadaEm,
      };
      await tx.salvar("prospeccao_execucao", e, e, n);
      return n as Cobertura;
    });
    let recebidos = 0;
    let etapa = "atualização da base";
    try {
      const atualizado = await this.ler(new URL("updated", ORIGEM));
      etapa = "validação da competência";
      const valor =
        typeof atualizado === "string" ? atualizado : z.object({ message: z.string() }).parse(atualizado).message;
      const dataBase = /^\d{4}-\d{2}$/.test(valor) ? `${valor}-01` : valor;
      z.string().date().parse(dataBase);
      if (Date.parse(dataBase) > +this.agora()) throw Error("data");
      if (estado.dataBase && estado.dataBase > dataBase) throw Error("Fonte retrocedeu a competência.");
      if (estado.dataBase && estado.dataBase !== dataBase) {
        estado = { ...estado, cursor: undefined, cursores: [], paginas: 0, recebidos: 0, iniciadaEm: inicio };
      }
      for (let pagina = 0; pagina < maxPaginas; pagina++) {
        const u = new URL(ORIGEM);
        u.search = new URLSearchParams({
          municipio: "5107958",
          uf: "MT",
          limit: "512",
          ...(estado.cursor ? { cursor: estado.cursor } : {}),
        }).toString();
        etapa = "leitura da página";
        const resposta = z
          .object({ data: z.array(z.unknown()).max(512), cursor: z.string().min(1).max(2000).nullish() })
          .parse(await this.ler(u));
        etapa = "validação da página";
        const proximoHash = resposta.cursor ? createHash("sha256").update(resposta.cursor).digest("hex") : null;
        if (
          resposta.cursor &&
          (resposta.cursor === estado.cursor || (proximoHash && estado.cursores?.includes(proximoHash)))
        )
          throw Error("Cursor não avançou.");
        const empresas = resposta.data.map((d) => normalizarEmpresaPublica(d, dataBase, this.agora()));
        const n: Cobertura = {
          ...estado,
          dataBase,
          cursor: resposta.cursor ?? undefined,
          cursores: proximoHash ? [...(estado.cursores ?? []), proximoHash].slice(-2000) : estado.cursores,
          concluida: !resposta.cursor,
          estado: resposta.cursor ? "parcial" : "concluida",
          paginas: estado.paginas + 1,
          recebidos: estado.recebidos + empresas.length,
          concluidaEm: !resposta.cursor ? this.agora().toISOString() : undefined,
          detalhe: resposta.cursor
            ? "Há mais páginas; a próxima rodada retoma de onde parou."
            : "Paginação da fonte concluída; não comprova cobertura integral da cidade.",
          retomarEm: undefined,
        };
        etapa = "persistência interna";
        await this.repo.transacao(t, async (tx) => {
          if ((await tx.obter<Cobertura>("prospeccao_execucao", e, e))?.posse !== posse)
            throw Error("Posse da coleta alterada.");
          for (const x of empresas) await tx.salvar("empresa_publica", `${e}:${x.cnpj}`, e, x);
          await tx.salvar("prospeccao_execucao", e, e, n);
          await tx.salvar("prospeccao_auditoria", `${e}:${randomUUID()}`, e, {
            ator,
            em: this.agora().toISOString(),
            recebidos: empresas.length,
            dataBase,
          });
        });
        estado = n;
        recebidos += empresas.length;
        if (n.concluida) break;
      }
      etapa = "finalização interna";
      await this.repo.transacao(t, async (tx) => {
        const a = await tx.obter<Cobertura>("prospeccao_execucao", e, e);
        if (a?.posse === posse) await tx.salvar("prospeccao_execucao", e, e, { ...a, posse: undefined });
      });
      return recebidos;
    } catch (erro) {
      const retomarEm = erro instanceof ErroFonte ? erro.retomarEm : new Date(+this.agora() + 3600000).toISOString();
      await this.repo.transacao(t, async (tx) => {
        const a = await tx.obter<Cobertura>("prospeccao_execucao", e, e);
        if (a?.posse === posse)
          await tx.salvar("prospeccao_execucao", e, e, {
            ...a,
            posse: undefined,
            estado: "falha",
            concluida: false,
            retomarEm,
            detalhe: `${erro instanceof ErroFonte ? `Fonte respondeu HTTP ${erro.status}.` : "Operação não concluída."} Etapa: ${etapa}. Últimas páginas válidas preservadas; próxima tentativa a partir de ${retomarEm}.`,
          });
      });
      throw new ErroColetaAdiada(retomarEm, recebidos);
    }
  }
  async comercial(t: string, e: string) {
    const r = await this.consultar(t, e);
    return {
      parcial: !r.cobertura.concluida,
      candidatos: r.empresas
        .filter((x) => x.situacao === 2 && !x.suprimida && !x.defasada)
        .map((x) => {
          const divisaoCnae = Math.floor(x.cnae / 100000);
          let segmento = "Comércio & Serviços Gerais";
          let afinidade =
            "Estabelecimento ativo de TGA; avaliar aderência a locação comercial ou parceria empresarial.";
          let capacidadeSugerida = "Locação comercial até R$ 5.000/mês";
          if (divisaoCnae === 41 || divisaoCnae === 43) {
            segmento = "Construção Civil & Obras";
            afinidade = "Atividade declarada de construção; avaliar parceria com Construtora Ultra ou suprimentos.";
            capacidadeSugerida = "Parceria operacional ou aquisição de lotes industriais/comerciais";
          } else if (divisaoCnae === 1) {
            segmento = "Agronegócio & Agropecuária";
            afinidade =
              "Produtor ou empresa agropecuária; alta capacidade para áreas de lazer, chácaras e alto padrão no Tarumã.";
            capacidadeSugerida = "Investimento imobiliário de R$ 1.5M a R$ 5M+";
          } else if (divisaoCnae === 86 || divisaoCnae === 87) {
            segmento = "Saúde & Clínicas Médicas";
            afinidade = "Atividade médica/saúde; interesse em salas corporativas no Centro ou sobrados residenciais.";
            capacidadeSugerida = "Salas corporativas ou residências de R$ 800k a R$ 2M";
          } else if (divisaoCnae === 49 || divisaoCnae === 52) {
            segmento = "Transporte & Logística";
            afinidade = "Logística e frotas; demanda por galpões industriais no Anel Viário / MT-480.";
            capacidadeSugerida = "Galpões logísticos e terrenos industriais";
          }
          return {
            cnpj: x.cnpj,
            nome: x.nome,
            bairro: x.bairro,
            atividade: x.atividade,
            segmento,
            capacidadeSugerida,
            url: x.url,
            observadoEm: x.observadoEm,
            versao: createHash("sha256")
              .update(JSON.stringify([x.cnpj, x.nome, x.atividade, x.dataBase, x.situacao, x.cnae, x.bairro]))
              .digest("hex"),
            motivo: afinidade,
            pendencias: [
              "Confirmar canal comercial e finalidade antes de abordar.",
              "Interesse, necessidade e autorização de contato não comprovados.",
              "Não compartilhar dados pessoais entre negócios sem base e autorização aplicáveis.",
            ],
          };
        }),
    };
  }
  async enriquecer(t: string, e: string, cnpj: string) {
    return this.repo.transacao(t, async (tx) => {
      const empresa = await tx.obter<EmpresaPublica>("empresa_publica", `${e}:${cnpj}`, e);
      if (!empresa) throw Error("Empresa não encontrada no cadastro.");
      const divisaoCnae = Math.floor(empresa.cnae / 100000);
      let segmento = "Comércio & Serviços";
      let perfilRecomendado = "Locação Comercial ou Terreno Padrão";
      let scoreAfinidade = 75;
      if (divisaoCnae === 41 || divisaoCnae === 43) {
        segmento = "Construção & Engenharia";
        perfilRecomendado = "Parceiro Construtora Ultra / Suprimentos";
        scoreAfinidade = 95;
      } else if (divisaoCnae === 1) {
        segmento = "Agronegócio & Produtor Rural";
        perfilRecomendado = "Residencial Alto Padrão (Tarumã / Jardim Europa) ou Chácaras";
        scoreAfinidade = 92;
      } else if (divisaoCnae === 86) {
        segmento = "Saúde & Médicos";
        perfilRecomendado = "Salas Médicas Centro ou Sobrado Tarumã";
        scoreAfinidade = 88;
      }
      return {
        ...empresa,
        segmento,
        perfilRecomendado,
        scoreAfinidade,
        faixaCapital:
          (empresa.capitalSocial ?? 0) > 1_000_000
            ? "Capital Superior a R$ 1.000.000"
            : (empresa.capitalSocial ?? 0) > 100_000
              ? "Capital entre R$ 100.000 e R$ 1.000.000"
              : "Capital Inicial / MEI",
      };
    });
  }
}
