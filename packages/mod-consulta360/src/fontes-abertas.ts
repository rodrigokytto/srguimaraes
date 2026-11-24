/** Consultas pontuais, sem varredura de bases ou inferência de crédito. */
export class ErroFonteAberta extends Error {
  codigo: "INVALIDO" | "LIMITE" | "NAO_ENCONTRADO" | "INDISPONIVEL";
  constructor(codigo: "INVALIDO" | "LIMITE" | "NAO_ENCONTRADO" | "INDISPONIVEL") {
    super({ INVALIDO: "Identificador inválido.", LIMITE: "Limite temporário de consultas atingido. Aguarde um minuto.", NAO_ENCONTRADO: "Registro não encontrado na fonte.", INDISPONIVEL: "Fonte indisponível ou retorno inválido. Tente novamente mais tarde." }[codigo]);
    this.codigo = codigo;
  }
}

export function normalizarCnpj(valor: string): string {
  if (!/^[\d.\/\s-]+$/.test(valor)) throw new ErroFonteAberta("INVALIDO");
  const d = valor.replace(/\D/g, "");
  if (d.length !== 14 || /^(\d)\1+$/.test(d)) throw new ErroFonteAberta("INVALIDO");
  const digito = (s: string, pesos: number[]) => {
    const resto = [...s].reduce((soma, v, i) => soma + Number(v) * pesos[i]!, 0) % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  const a = digito(d.slice(0, 12), [5,4,3,2,9,8,7,6,5,4,3,2]);
  const b = digito(d.slice(0, 12) + a, [6,5,4,3,2,9,8,7,6,5,4,3,2]);
  if (d.slice(-2) !== `${a}${b}`) throw new ErroFonteAberta("INVALIDO");
  return d;
}

const texto = (v: unknown): string | null => typeof v === "string" && v.trim() ? v.trim() : null;

export class FontesAbertasConsulta360 {
  private cache = new Map<string, { expira: number; dados: Record<string, unknown> }>();
  private janelas = new Map<string, { inicio: number; quantidade: number }>();
  private pendentes = new Map<string, Promise<Record<string, unknown>>>();
  private transporte: typeof fetch;
  private agora: () => number;

  constructor(config: { transporte?: typeof fetch; agora?: () => number } = {}) {
    this.transporte = config.transporte ?? fetch;
    this.agora = config.agora ?? Date.now;
  }

  async consultar(tenantId: string, tipo: "cnpj" | "cep", identificador: string) {
    if (!tenantId) throw new ErroFonteAberta("INVALIDO");
    const id = tipo === "cnpj" ? normalizarCnpj(identificador) : identificador.replace(/[-\s]/g, "");
    if (tipo === "cep" && !/^\d{8}$/.test(id)) throw new ErroFonteAberta("INVALIDO");
    const chave = JSON.stringify([tenantId, tipo, id]);
    const agora = this.agora();
    for (const [k, v] of this.cache) if (v.expira <= agora) this.cache.delete(k);
    for (const [k, v] of this.janelas) if (agora - v.inicio >= 60_000) this.janelas.delete(k);
    const salvo = this.cache.get(chave);
    if (salvo) return { ...salvo.dados, emCache: true };
    const pendente = this.pendentes.get(chave);
    if (pendente) return pendente;
    const janela = this.janelas.get(tenantId) ?? { inicio: agora, quantidade: 0 };
    if (janela.quantidade >= 10 || this.pendentes.size >= 20 || this.janelas.size >= 1000 && !this.janelas.has(tenantId)) throw new ErroFonteAberta("LIMITE");
    janela.quantidade++;
    this.janelas.set(tenantId, janela);
    const promessa = this.obter(tipo, id).then((dados) => {
      if (this.cache.size >= 1000) this.cache.delete(this.cache.keys().next().value!);
      this.cache.set(chave, { expira: this.agora() + 3_600_000, dados });
      return dados;
    });
    this.pendentes.set(chave, promessa);
    try { return await promessa; } finally { this.pendentes.delete(chave); }
  }

  private async obter(tipo: "cnpj" | "cep", id: string): Promise<Record<string, unknown>> {
    const url = tipo === "cnpj" ? `https://brasilapi.com.br/api/cnpj/v1/${id}` : `https://viacep.com.br/ws/${id}/json/`;
    try {
      const resp = await this.transporte(url, { signal: AbortSignal.timeout(10_000), redirect: "error", headers: { Accept: "application/json" } });
      if (resp.status === 404) throw new ErroFonteAberta("NAO_ENCONTRADO");
      if (resp.status === 429) throw new ErroFonteAberta("LIMITE");
      if (!resp.ok) throw new ErroFonteAberta("INDISPONIVEL");
      const d = await resp.json() as Record<string, unknown>;
      if (!d || typeof d !== "object" || Array.isArray(d)) throw new ErroFonteAberta("INDISPONIVEL");
      if (d.erro === true || d.erro === "true") throw new ErroFonteAberta("NAO_ENCONTRADO");
      if (tipo === "cnpj" && (String(d.cnpj).replace(/\D/g, "") !== id || !texto(d.razao_social))) throw new ErroFonteAberta("INDISPONIVEL");
      if (tipo === "cep" && (String(d.cep).replace(/\D/g, "") !== id || !texto(d.localidade) || !texto(d.uf))) throw new ErroFonteAberta("INDISPONIVEL");
      const dados = tipo === "cnpj" ? {
        cnpj: id, razaoSocial: texto(d.razao_social), nomeFantasia: texto(d.nome_fantasia),
        situacaoCadastral: texto(d.descricao_situacao_cadastral), municipio: texto(d.municipio), uf: texto(d.uf),
        cnaePrincipal: typeof d.cnae_fiscal === "number" ? d.cnae_fiscal : null,
        atividadePrincipal: texto(d.cnae_fiscal_descricao), naturezaJuridica: texto(d.natureza_juridica),
        inicioAtividade: texto(d.data_inicio_atividade),
        porte: texto(d.porte),
        capitalSocialReais: typeof d.capital_social === "number" && Number.isFinite(d.capital_social) ? d.capital_social : null,
        opcaoSimples: typeof d.opcao_pelo_simples === "boolean" ? d.opcao_pelo_simples : null,
        opcaoMei: typeof d.opcao_pelo_mei === "boolean" ? d.opcao_pelo_mei : null,
        dataSituacaoCadastral: texto(d.data_situacao_cadastral),
        endereco: { cep: texto(d.cep), logradouro: texto(d.logradouro), numero: texto(d.numero), complemento: texto(d.complemento), bairro: texto(d.bairro), municipio: texto(d.municipio), uf: texto(d.uf) },
        contato: { email: texto(d.email), telefone1: texto(d.ddd_telefone_1), telefone2: texto(d.ddd_telefone_2) },
        atividadesSecundarias: Array.isArray(d.cnaes_secundarios) ? d.cnaes_secundarios.map((v: unknown) => {
          const a = v && typeof v === "object" ? v as Record<string, unknown> : {};
          return { codigo: typeof a.codigo === "number" ? a.codigo : null, descricao: texto(a.descricao) };
        }) : null,
        quadroSocietario: Array.isArray(d.qsa) ? d.qsa.map((v: unknown) => {
          const s = v && typeof v === "object" ? v as Record<string, unknown> : {};
          return { nome: texto(s.nome_socio), qualificacao: texto(s.qualificacao_socio), entradaSociedade: texto(s.data_entrada_sociedade) };
        }) : null,
      } : { cep: id, municipio: texto(d.localidade), uf: texto(d.uf), logradouro: texto(d.logradouro), bairro: texto(d.bairro), codigoIbge: texto(d.ibge) };
      return { tipo, fonte: tipo === "cnpj" ? "BrasilAPI / Minha Receita" : "ViaCEP", consultadoEm: new Date(this.agora()).toISOString(), emCache: false,
        aviso: "Dados cadastrais da fonte pública, sujeitos à atualização. Não constituem relatório de crédito, comprovação de renda ou certidão fiscal.", dados };
    } catch (erro) {
      if (erro instanceof ErroFonteAberta) throw erro;
      throw new ErroFonteAberta("INDISPONIVEL");
    }
  }
}
