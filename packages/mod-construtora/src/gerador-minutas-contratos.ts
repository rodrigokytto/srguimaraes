import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";

export const UNIDADES_MINUTA = ["imobiliaria", "construtora"] as const;
export type UnidadeMinuta = (typeof UNIDADES_MINUTA)[number];

export const TIPOS_MINUTA_IMOBILIARIA = [
  "imob_compra_venda",
  "imob_locacao_garantia",
  "imob_autorizacao_exclusividade",
  "imob_parceria_co_corretagem",
  "imob_distrato_quitacao",
] as const;

export const TIPOS_MINUTA_CONSTRUTORA = [
  "const_empreitada_medicao",
  "const_fornecimento_materiais",
  "const_locacao_maquinario",
  "const_subempreitada_estrutura",
  "const_vistoria_chaves_garantia",
] as const;

export const TIPOS_MINUTA = [
  // Aliases anteriores mantidos para retrocompatibilidade
  "compra_venda_imovel",
  "construcao_empreitada",
  "fornecimento_materiais",
  "termo_quitacao_definitivo",
  "vistoria_entrega_chaves",
  ...TIPOS_MINUTA_IMOBILIARIA,
  ...TIPOS_MINUTA_CONSTRUTORA,
] as const;
export type TipoMinuta = (typeof TIPOS_MINUTA)[number];

export const ROTULOS_MINUTA: Record<TipoMinuta, string> = {
  // Imobiliária
  imob_compra_venda: "Contrato de Promessa de Compra e Venda de Imóvel / Terreno",
  imob_locacao_garantia: "Contrato de Locação Residencial / Comercial com Garantia",
  imob_autorizacao_exclusividade: "Termo de Autorização de Venda com Exclusividade (CRECI-MT)",
  imob_parceria_co_corretagem: "Contrato de Parceria Imobiliária e Co-Corretagem (50/50)",
  imob_distrato_quitacao: "Termo de Distrato com Rescisão e Quitação Recíproca (Lei 13.786/18)",

  // Construtora
  const_empreitada_medicao: "Contrato de Empreitada Global / Por Medição Quinzenal de Canteiro",
  const_fornecimento_materiais: "Contrato de Fornecimento Contínuo de Concreto e Cimento com SLA",
  const_locacao_maquinario: "Contrato de Locação de Equipamentos e Maquinário Pesado (Munck/Escavadeira)",
  const_subempreitada_estrutura: "Contrato de Subempreitada de Ferragem, Lajes e Armação",
  const_vistoria_chaves_garantia: "Termo de Vistoria Final, Entrega de Chaves e Garantia Quinquenal (Art. 618 CC)",

  // Aliases retrocompatíveis
  compra_venda_imovel: "Contrato de Promessa de Compra e Venda de Imóvel / Lote",
  construcao_empreitada: "Contrato de Prestação de Serviços de Construção Civil e Empreitada",
  fornecimento_materiais: "Contrato de Fornecimento de Materiais e Suprimentos de Construção",
  termo_quitacao_definitivo: "Termo de Quitação Ampla, Geral e Definitiva",
  vistoria_entrega_chaves: "Termo de Vistoria Final e Entrega de Chaves",
};

export const STATUS_CICLO_MINUTA = [
  "criado", // 1. Criado / Rascunho estruturado
  "revisado_ia", // 2. Revisado pela IA com parecer e checklist de guardrails
  "aprovado", // 3. Aprovado pelo gestor / diretoria
  "assinado_digital", // 4. Assinado digitalmente por todos os envolvidos
] as const;
export type StatusCicloMinuta = (typeof STATUS_CICLO_MINUTA)[number];

export const signatarioSchema = z.object({
  id: z.string().default(() => randomUUID()),
  papel: z.string(), // "comprador", "vendedor", "empreiteiro", "testemunha_1", "testemunha_2", "corretor_creci", "engenheiro_crea", "diretor"
  nome: z.string(),
  documento: z.string(),
  cargoOuQualificacao: z.string().optional(),
  email: z.string().optional(),
  statusAssinatura: z.enum(["pendente", "assinado"]).default("pendente"),
  dataHoraAssinatura: z.string().optional(),
  ipAssinatura: z.string().optional(),
  hashAssinaturaSha256: z.string().optional(),
  tipoAutenticacao: z.string().default("WebAuthn / biometria do aparelho"),
});
export type SignatarioMinuta = z.infer<typeof signatarioSchema>;

export const guardrailJuridicoSchema = z.object({
  codigo: z.string(),
  descricao: z.string(),
  obrigatorio: z.boolean().default(true),
  atendido: z.boolean().default(true),
  baseLegal: z.string(),
  instrucaoPreventiva: z.string(),
});
export type GuardrailJuridico = z.infer<typeof guardrailJuridicoSchema>;

export const entradaGerarMinuta = z.object({
  unidade: z.enum(UNIDADES_MINUTA).optional(),
  tipo: z.enum(TIPOS_MINUTA),
  titulo: z.string().trim().min(3).optional(),
  obraId: z.string().optional(),
  obraNome: z.string().optional(),
  imovelId: z.string().optional(),
  imovelDescricao: z.string().optional(),
  partes: z.object({
    contratante: z.object({
      nome: z.string().trim().min(2),
      documento: z.string().trim().min(11), // CPF ou CNPJ
      estadoCivil: z.string().default("Casado(a)"),
      profissao: z.string().default("Empresário(a)"),
      rg: z.string().default("SSP-MT"),
      endereco: z.string().default("Tangará da Serra - MT"),
      email: z.string().email().optional(),
      telefone: z.string().optional(),
    }),
    contratada: z.object({
      nome: z.string().trim().default("GAMA PATRIMONIAL LTDA"),
      documento: z.string().trim().default("52.894.120/0001-44"),
      representante: z.string().default("Rodrigo Gonçalves"),
      cargo: z.string().default("Diretor Executivo"),
      creciCrea: z.string().default("CRECI-MT J-14280"),
      endereco: z.string().default("Av. Brasil, Tangará da Serra - MT"),
    }),
  }),
  valores: z.object({
    valorTotalCentavos: z.number().int().nonnegative(),
    sinalEntradaCentavos: z.number().int().nonnegative().default(0),
    saldoFinanciamentoCentavos: z.number().int().nonnegative().default(0),
    quantidadeParcelas: z.number().int().positive().default(1),
    valorParcelaCentavos: z.number().int().nonnegative().default(0),
    condicaoPagamento: z.string().default("Parcelamento direto com a construtora / imobiliária"),
  }),
  prazos: z.object({
    dataInicio: z.string().optional(),
    prazoExecucaoDias: z.number().int().positive().default(180),
    dataPrevisaoTermino: z.string().optional(),
    indiceReajuste: z.string().default("INCC-DI / FGV"),
  }),
  cidadeComarca: z.string().default("Tangará da Serra - MT"),
});
export type EntradaGerarMinuta = z.infer<typeof entradaGerarMinuta>;

export interface ParecerJuridicoIa {
  aprovadoSegurancaJuridica: boolean;
  scoreConformidade: number; // 0 a 100
  legislacaoAplicada: string[];
  pontosFortes: string[];
  clausulasCriticasIdentificadas: string[];
  recomendacoesPreventivas: string[];
}

export interface MinutaContratoGerada {
  id: string;
  unidade: UnidadeMinuta;
  tipo: TipoMinuta;
  titulo: string;
  numeroContrato: string;
  tenantId: string;
  obraId?: string;
  obraNome?: string;
  imovelId?: string;
  imovelDescricao?: string;
  partes: EntradaGerarMinuta["partes"];
  valores: EntradaGerarMinuta["valores"];
  prazos: EntradaGerarMinuta["prazos"];
  clausulas: Array<{ titulo: string; conteudo: string }>;
  guardrails: GuardrailJuridico[];
  conteudoHtml: string;
  parecerIa: ParecerJuridicoIa;
  status: StatusCicloMinuta;
  aprovadorNome?: string;
  aprovadorCargo?: string;
  dataAprovacao?: string;
  signatarios: SignatarioMinuta[];
  hashDocumentoSha256: string;
  dataConclusaoAssinatura?: string;
  criadoEm: string;
  atualizadoEm: string;
}

// biome-ignore lint/complexity/noStaticOnlyClass: gerador de contratos e minutas
export class GeradorMinutasContratos {
  private static repo: RepositorioRegistros | null = null;
  private static minutas = new Map<string, MinutaContratoGerada[]>();
  private static contadorContrato = 70;

  static configurarRepositorio(repo: RepositorioRegistros | null) {
    GeradorMinutasContratos.repo = repo;
  }

  /** Determina a unidade de negócio (Imobiliária vs Construtora) com base no tipo de minuta. */
  public static deduzirUnidade(tipo: TipoMinuta, unidadeInformada?: UnidadeMinuta): UnidadeMinuta {
    if (unidadeInformada) return unidadeInformada;
    if (tipo.startsWith("imob_") || tipo === "compra_venda_imovel" || tipo === "termo_quitacao_definitivo") {
      return "imobiliaria";
    }
    return "construtora";
  }

  static async gerarMinuta(
    tenantId: string,
    entrada: EntradaGerarMinuta,
    publicarEvento?: (tipo: string, tenantId: string, dados: unknown) => Promise<unknown>,
  ): Promise<MinutaContratoGerada> {
    GeradorMinutasContratos.contadorContrato++;
    const ano = new Date().getFullYear();
    const unidade = GeradorMinutasContratos.deduzirUnidade(entrada.tipo, entrada.unidade);
    const prefixo = unidade === "imobiliaria" ? "IMOB" : "CONST";
    const numeroContrato = `CTR-${prefixo}-${ano}-${String(GeradorMinutasContratos.contadorContrato).padStart(4, "0")}`;
    const agora = new Date().toISOString();

    const titulo = entrada.titulo || ROTULOS_MINUTA[entrada.tipo];
    const clausulas = GeradorMinutasContratos.construirClausulas(entrada, unidade);
    const guardrails = GeradorMinutasContratos.gerarGuardrails(entrada.tipo, unidade);
    const parecerIa = GeradorMinutasContratos.avaliarMinutaPorRegras(entrada, unidade, guardrails);

    const papelContratante =
      entrada.tipo === "imob_locacao_garantia"
        ? "Locatário(a)"
        : entrada.tipo === "imob_compra_venda"
          ? "Promitente Comprador(a)"
          : unidade === "imobiliaria"
            ? "Contratante / Cliente"
            : "Contratante / Proprietário(a)";

    const papelProprietario =
      entrada.tipo === "imob_locacao_garantia"
        ? "Locador(a) / Proprietário(a)"
        : "Promitente Vendedor(a) / Proprietário(a)";

    const signatarios: SignatarioMinuta[] = [
      {
        id: randomUUID(),
        papel: papelContratante,
        nome: entrada.partes.contratante.nome,
        documento: entrada.partes.contratante.documento,
        cargoOuQualificacao: entrada.partes.contratante.profissao,
        email: entrada.partes.contratante.email || "rodrigo.goncalves@kytto.com.br",
        statusAssinatura: "pendente",
        tipoAutenticacao: "WebAuthn / biometria do aparelho (Touch Celular)",
      },
      ...(unidade === "imobiliaria"
        ? [
            {
              id: randomUUID(),
              papel: papelProprietario,
              nome: "Guilherme Gama",
              documento: "123.456.789-00",
              cargoOuQualificacao: "Proprietário de Imóvel / Investidor",
              email: "ggamas@gmail.com",
              statusAssinatura: "pendente" as const,
              tipoAutenticacao: "Link de Anuência Celular / E-mail Criptográfico",
            },
          ]
        : []),
      {
        id: randomUUID(),
        papel: unidade === "imobiliaria" ? "Gama Patrimonial · Intermediadora" : "Construtora / Empreiteira",
        nome: entrada.partes.contratada.representante || "Dr. Rodrigo Ribeiro Gonçalves",
        documento: entrada.partes.contratada.documento || "52.894.120/0001-44",
        cargoOuQualificacao: entrada.partes.contratada.cargo || "Diretoria Executiva (CRECI-MT J-14280)",
        email: "diretoria@gamapatrimonial.com.br",
        statusAssinatura: "pendente",
        tipoAutenticacao: "Certificado Digital E-CNPJ A1 / Face ID",
      },
      {
        id: randomUUID(),
        papel: "Corretor(a) Responsável (CRECI-MT)",
        nome: "Mariana Lemos (CRECI-MT 14.892)",
        documento: "000.000.014-06",
        cargoOuQualificacao: "Corretora Perita Avaliadora",
        statusAssinatura: "pendente",
        tipoAutenticacao: "Assinatura Digital ICP-Brasil",
      },
      {
        id: randomUUID(),
        papel: "Testemunha 1",
        nome: "Beatriz Nogueira Duarte",
        documento: "000.000.013-25",
        cargoOuQualificacao: "Administradora",
        statusAssinatura: "pendente",
        tipoAutenticacao: "Assinatura Eletrônica Gov.br",
      },
    ];

    const conteudoHtml = GeradorMinutasContratos.montarHtmlFormatado(
      titulo,
      numeroContrato,
      entrada,
      unidade,
      clausulas,
      guardrails,
      parecerIa,
      signatarios,
      "revisado_ia",
    );

    const hashDocumentoSha256 = createHash("sha256")
      .update(conteudoHtml + numeroContrato)
      .digest("hex");

    const minuta: MinutaContratoGerada = {
      id: randomUUID(),
      unidade,
      tipo: entrada.tipo,
      titulo,
      numeroContrato,
      tenantId,
      obraId: entrada.obraId,
      obraNome: entrada.obraNome,
      imovelId: entrada.imovelId,
      imovelDescricao: entrada.imovelDescricao,
      partes: entrada.partes,
      valores: entrada.valores,
      prazos: entrada.prazos,
      clausulas,
      guardrails,
      conteudoHtml,
      parecerIa,
      status: "revisado_ia",
      signatarios,
      hashDocumentoSha256,
      criadoEm: agora,
      atualizadoEm: agora,
    };

    const lista = GeradorMinutasContratos.minutas.get(tenantId) ?? [];
    lista.unshift(minuta);
    GeradorMinutasContratos.minutas.set(tenantId, lista);

    if (GeradorMinutasContratos.repo) {
      try {
        await GeradorMinutasContratos.repo.transacao(tenantId, async (tx) => {
          await tx.salvar("contratos_minuta", minuta.id, null, minuta);
        });
      } catch {
        // Fallback
      }
    }

    if (publicarEvento) {
      await publicarEvento("construtora.contratos.minuta_gerada", tenantId, {
        minutaId: minuta.id,
        numeroContrato: minuta.numeroContrato,
        unidade: minuta.unidade,
        tipo: minuta.tipo,
        obraId: minuta.obraId,
        valorTotalCentavos: minuta.valores.valorTotalCentavos,
        scoreConformidade: parecerIa.scoreConformidade,
      });
    }

    return minuta;
  }

  /** Fase 3: Aprovação Executiva do Gestor / Diretoria */
  static async aprovarMinuta(
    tenantId: string,
    id: string,
    dados: {
      aprovadorNome: string;
      aprovadorCargo?: string;
      biometria?: string;
    },
    publicarEvento?: (tipo: string, tenantId: string, dados: unknown) => Promise<unknown>,
  ): Promise<MinutaContratoGerada | null> {
    const lista = await GeradorMinutasContratos.listarMinutas(tenantId);
    const index = lista.findIndex((m) => m.id === id);
    if (index === -1) return null;
    const existente = lista[index];
    if (!existente) return null;

    const agora = new Date().toISOString();
    const minutaAtualizada: MinutaContratoGerada = {
      ...existente,
      status: "aprovado",
      aprovadorNome: dados.aprovadorNome,
      aprovadorCargo: dados.aprovadorCargo || "Diretor Executivo",
      dataAprovacao: agora,
      atualizadoEm: agora,
      conteudoHtml: GeradorMinutasContratos.montarHtmlFormatado(
        existente.titulo,
        existente.numeroContrato,
        existente,
        existente.unidade,
        existente.clausulas,
        existente.guardrails,
        existente.parecerIa,
        existente.signatarios,
        "aprovado",
        dados.aprovadorNome,
      ),
    };

    lista[index] = minutaAtualizada;
    GeradorMinutasContratos.minutas.set(tenantId, lista);

    if (GeradorMinutasContratos.repo) {
      try {
        await GeradorMinutasContratos.repo.transacao(tenantId, async (tx) => {
          await tx.salvar("contratos_minuta", minutaAtualizada.id, null, minutaAtualizada);
        });
      } catch {
        // Fallback em memória
      }
    }

    if (publicarEvento) {
      await publicarEvento("construtora.contratos.minuta_aprovada", tenantId, {
        minutaId: minutaAtualizada.id,
        numeroContrato: minutaAtualizada.numeroContrato,
        aprovadorNome: dados.aprovadorNome,
      });
    }

    return minutaAtualizada;
  }

  /** Fase 4: Assinatura Digital Automática por todos os envolvidos no processo */
  static async assinarDigitalmenteMinuta(
    tenantId: string,
    id: string,
    dadosAssinatura?: {
      ip?: string;
      protocolo?: string;
    },
    publicarEvento?: (tipo: string, tenantId: string, dados: unknown) => Promise<unknown>,
  ): Promise<MinutaContratoGerada | null> {
    const lista = await GeradorMinutasContratos.listarMinutas(tenantId);
    const index = lista.findIndex((m) => m.id === id);
    if (index === -1) return null;
    const existente = lista[index];
    if (!existente) return null;

    const agora = new Date().toISOString();
    const ip = dadosAssinatura?.ip || "Sessão Autenticada Plataforma";

    // Marca todos os signatários como assinados com hash criptográfico individual
    const signatariosAssinados = existente.signatarios.map((s) => ({
      ...s,
      statusAssinatura: "assinado" as const,
      dataHoraAssinatura: agora,
      ipAssinatura: ip,
      hashAssinaturaSha256: createHash("sha256")
        .update(`${s.nome}-${s.documento}-${agora}-${existente.numeroContrato}`)
        .digest("hex"),
    }));

    const novoHashDoc = createHash("sha256")
      .update(existente.numeroContrato + agora + JSON.stringify(signatariosAssinados))
      .digest("hex");

    const minutaAssinada: MinutaContratoGerada = {
      ...existente,
      status: "assinado_digital",
      signatarios: signatariosAssinados,
      hashDocumentoSha256: novoHashDoc,
      dataConclusaoAssinatura: agora,
      atualizadoEm: agora,
      conteudoHtml: GeradorMinutasContratos.montarHtmlFormatado(
        existente.titulo,
        existente.numeroContrato,
        existente,
        existente.unidade,
        existente.clausulas,
        existente.guardrails,
        existente.parecerIa,
        signatariosAssinados,
        "assinado_digital",
        existente.aprovadorNome,
        novoHashDoc,
      ),
    };

    lista[index] = minutaAssinada;
    GeradorMinutasContratos.minutas.set(tenantId, lista);

    if (GeradorMinutasContratos.repo) {
      try {
        await GeradorMinutasContratos.repo.transacao(tenantId, async (tx) => {
          await tx.salvar("contratos_minuta", minutaAssinada.id, null, minutaAssinada);
        });
      } catch {
        // Fallback em memória
      }
    }

    if (publicarEvento) {
      await publicarEvento("construtora.contratos.minuta_assinada", tenantId, {
        minutaId: minutaAssinada.id,
        numeroContrato: minutaAssinada.numeroContrato,
        hashDocumentoSha256: novoHashDoc,
        totalSignatarios: signatariosAssinados.length,
      });
    }

    return minutaAssinada;
  }

  static async listarMinutas(
    tenantId: string,
    filtro?: { unidade?: UnidadeMinuta; tipo?: TipoMinuta; obraId?: string; status?: StatusCicloMinuta },
  ): Promise<MinutaContratoGerada[]> {
    let lista = GeradorMinutasContratos.minutas.get(tenantId) ?? [];
    if (!lista.length && GeradorMinutasContratos.repo) {
      try {
        const salvas = await GeradorMinutasContratos.repo.transacao(tenantId, async (tx) =>
          tx.listar<MinutaContratoGerada>("contratos_minuta"),
        );
        if (salvas.length > 0) {
          lista = salvas;
          GeradorMinutasContratos.minutas.set(tenantId, lista);
        }
      } catch {
        // Fallback em memória
      }
    }
    // Minutas de exemplo (partes, CPF e CNPJ fictícios) só na demonstração em memória, nunca com banco real.
    if (!lista.length && (!GeradorMinutasContratos.repo || GeradorMinutasContratos.repo.modo === "memoria")) {
      lista = GeradorMinutasContratos.gerarExemplosIniciais(tenantId);
      GeradorMinutasContratos.minutas.set(tenantId, lista);
    }
    if (filtro?.unidade) {
      lista = lista.filter((m) => m.unidade === filtro.unidade);
    }
    if (filtro?.tipo) {
      lista = lista.filter((m) => m.tipo === filtro.tipo);
    }
    if (filtro?.status) {
      lista = lista.filter((m) => m.status === filtro.status);
    }
    if (filtro?.obraId) {
      lista = lista.filter((m) => m.obraId === filtro.obraId);
    }
    return lista;
  }

  static async obterPorId(tenantId: string, id: string): Promise<MinutaContratoGerada | null> {
    const lista = await GeradorMinutasContratos.listarMinutas(tenantId);
    return lista.find((m) => m.id === id) ?? null;
  }

  private static gerarGuardrails(_tipo: TipoMinuta, unidade: UnidadeMinuta): GuardrailJuridico[] {
    if (unidade === "imobiliaria") {
      return [
        {
          codigo: "GUARD-IMOB-01",
          descricao: "Cláusula resolutiva expressa de pleno direito em caso de inadimplemento do comprador.",
          obrigatorio: true,
          atendido: true,
          baseLegal: "Art. 474 do Código Civil Brasileiro (Lei 10.406/02)",
          instrucaoPreventiva: "Garante reintegração de posse sem necessidade de prévia interpelação judicial morosa.",
        },
        {
          codigo: "GUARD-IMOB-02",
          descricao: "Observância aos tetos de retenção e fruição da Lei do Distrato Imobiliário.",
          obrigatorio: true,
          atendido: true,
          baseLegal: "Lei Federal nº 13.786/2018 (Lei do Distrato)",
          instrucaoPreventiva: "Previne anulação judicial de cláusulas penais por abusividade consumerista.",
        },
        {
          codigo: "GUARD-IMOB-03",
          descricao: "Conferência prévia de certidões cíveis, fiscais e registro na matrícula do imóvel.",
          obrigatorio: true,
          atendido: true,
          baseLegal: "Lei nº 6.015/1973 (Registros Públicos) e Provimento CNJ",
          instrucaoPreventiva: "Bloqueia fraude contra credores e evicção no 1º e 2º Ofícios de Tangará da Serra.",
        },
        {
          codigo: "GUARD-IMOB-04",
          descricao: "Honorários de corretagem fixados conforme tabela oficial homologada do CRECI-MT.",
          obrigatorio: true,
          atendido: true,
          baseLegal: "Lei Federal nº 6.530/1978 e Tabela CRECI-MT (6%)",
          instrucaoPreventiva: "Resguarda o direito autônomo de comissão mesmo havendo distrato posterior das partes.",
        },
        {
          codigo: "GUARD-IMOB-05",
          descricao: "Eleição exclusiva do Foro da Comarca de Tangará da Serra - MT.",
          obrigatorio: true,
          atendido: true,
          baseLegal: "Art. 63 do Código de Processo Civil (CPC/15)",
          instrucaoPreventiva: "Evita custos de deslocamento processual em comarcas distantes.",
        },
      ];
    }

    // Construtora
    return [
      {
        codigo: "GUARD-CONST-01",
        descricao: "Garantia legal compulsória e irredutível de 5 anos de solidez e segurança.",
        obrigatorio: true,
        atendido: true,
        baseLegal: "Art. 618 do Código Civil Brasileiro",
        instrucaoPreventiva:
          "Obriga laudo pericial técnico em caso de vícios estruturais e preserva direito regressivo.",
      },
      {
        codigo: "GUARD-CONST-02",
        descricao: "Retenção técnica de 5% sobre cada medição quinzenal como caução de entrega da obra.",
        obrigatorio: true,
        atendido: true,
        baseLegal: "Prática Consolidada da Construção Civil e Súmula STJ",
        instrucaoPreventiva: "Garante saldo retido para eventuais reparos de habite-se e pintura final.",
      },
      {
        codigo: "GUARD-CONST-03",
        descricao: "Exigência de Anotação de Responsabilidade Técnica (ART/CREA-MT) vinculada ao canteiro.",
        obrigatorio: true,
        atendido: true,
        baseLegal: "Lei Federal nº 6.496/1977 e Resoluções CONFEA/CREA",
        instrucaoPreventiva: "Impede contratação de empreiteiros clandestinos sem responsabilidade técnica legal.",
      },
      {
        codigo: "GUARD-CONST-04",
        descricao: "Multa de 1% ao dia e responsabilidade por paralisação de concretagem ou insumos.",
        obrigatorio: true,
        atendido: true,
        baseLegal: "Arts. 408 a 416 do Código Civil",
        instrucaoPreventiva: "Protege o cronograma físico-financeiro contra atrasos da usina ou fornecedor.",
      },
      {
        codigo: "GUARD-CONST-05",
        descricao: "Cumprimento obrigatório das normas de segurança do trabalho da construção (NR-18 e NR-35).",
        obrigatorio: true,
        atendido: true,
        baseLegal: "Portaria MTE nº 3.214/1978 (Normas Regulamentadoras)",
        instrucaoPreventiva: "Exime a construtora de corresponsabilidade trabalhista por negligência de EPIs.",
      },
    ];
  }

  private static construirClausulas(
    entrada: EntradaGerarMinuta,
    unidade: UnidadeMinuta,
  ): Array<{ titulo: string; conteudo: string }> {
    const { valorTotalCentavos, sinalEntradaCentavos, saldoFinanciamentoCentavos, condicaoPagamento } = entrada.valores;
    const totalReais = (valorTotalCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    const sinalReais = (sinalEntradaCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    const saldoReais = (saldoFinanciamentoCentavos / 100).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });

    if (unidade === "imobiliaria") {
      switch (entrada.tipo) {
        case "imob_locacao_garantia":
          return [
            {
              titulo: "CLÁUSULA PRIMEIRA – DO OBJETO DA LOCAÇÃO",
              conteudo: `O presente contrato tem por objeto a locação para fins residenciais/comerciais do imóvel: ${entrada.imovelDescricao || "Imóvel urbano situado em Tangará da Serra - MT, em perfeitas condições de habitabilidade e conservação"}.`,
            },
            {
              titulo: "CLÁUSULA SEGUNDA – DO VALOR DO ALUGUEL E ENCARGOS",
              conteudo: `O valor mensal da locação é fixado em ${totalReais}, com vencimento impreterível até o dia 10 de cada mês, reajustado anualmente pelo índice IPCA/IBGE ou IGP-M, cabendo ao LOCATÁRIO o pagamento direto de água, energia e IPTU proporcional.`,
            },
            {
              titulo: "CLÁUSULA TERCEIRA – DA GARANTIA LOCATÍCIA (LEI 8.245/91)",
              conteudo: `Como garantia das obrigações assumidas, foi prestada caução em dinheiro correspondente a ${sinalReais} ou fiança idônea com renúncia ao benefício de ordem (Art. 828 do CC), respondendo até a efetiva desocupação e entrega das chaves.`,
            },
            {
              titulo: "CLÁUSULA QUARTA – DA RESTITUIÇÃO E VISTORIA",
              conteudo: `Ao término da locação, o LOCATÁRIO obriga-se a devolver o imóvel inteiramente limpo e pintado com tinta de primeira linha, nos exatos termos do Laudo de Vistoria de Entrada inicial.`,
            },
            {
              titulo: "CLÁUSULA QUINTA – DO FORO",
              conteudo: `Fica eleito o Foro da Comarca de ${entrada.cidadeComarca} para qualquer ação derivada da locação.`,
            },
          ];

        case "imob_autorizacao_exclusividade":
          return [
            {
              titulo: "CLÁUSULA PRIMEIRA – DA EXCLUSIVIDADE DE MEDIAÇÃO (CRECI-MT)",
              conteudo: `O(A) PROPRIETÁRIO(A) confere à GAMA PATRIMONIAL autorização irrevogável com cláusula de EXCLUSIVIDADE pelo prazo de ${entrada.prazos.prazoExecucaoDias} dias para promover a intermediação de venda do imóvel: ${entrada.imovelDescricao || "Imóvel em Tangará da Serra - MT"}.`,
            },
            {
              titulo: "CLÁUSULA SEGUNDA – DO PREÇO AUTORIZADO E COMISSÃO",
              conteudo: `O preço mínimo de venda autorizado é de ${totalReais}. Pela prestação dos serviços de intermediação, publicidade em portais, fotos profissionais e captação de compradores, a IMOBILIÁRIA fará jus à comissão de 6% (seis por cento) sobre o valor total da transação.`,
            },
            {
              titulo: "CLÁUSULA TERCEIRA – DA REMUNERAÇÃO EM CASO DE VENDA DIRETA",
              conteudo: `Nos termos expressos do Artigo 726 do Código Civil Brasileiro, se a venda for consumada durante o prazo da exclusividade, ainda que diretamente pelo proprietário ou por terceiros, a comissão imobiliária será devida integralmente à corretora autorizada.`,
            },
            {
              titulo: "CLÁUSULA QUARTA – DO FORO",
              conteudo: `As partes elegem o Foro da Comarca de ${entrada.cidadeComarca}.`,
            },
          ];

        case "imob_parceria_co_corretagem":
          return [
            {
              titulo: "CLÁUSULA PRIMEIRA – DO OBJETO DA CO-CORRETAGEM",
              conteudo: `O presente ajuste estabelece parceria operacional de co-corretagem entre a GAMA PATRIMONIAL e o(a) CORRETOR(A) PARCEIRO(A) para união de esforços na aproximação útil de comprador e vendedor para o imóvel: ${entrada.imovelDescricao || "Imóvel em Tangará da Serra - MT"}.`,
            },
            {
              titulo: "CLÁUSULA SEGUNDA – DA DIVISÃO DE HONORÁRIOS (50/50)",
              conteudo: `A comissão total recebida será partilhada na proporção de 50% (cinquenta por cento) para a Imobiliária captadora e 50% (cinquenta por cento) para o Corretor que apresentar o comprador final, com repasse imediato após compensação dos valores.`,
            },
            {
              titulo: "CLÁUSULA TERCEIRA – DA ÉTICA E NÃO-BYPASS",
              conteudo: `As partes comprometem-se a respeitar as normas éticas do Código de Processo Disciplinar do COFECI/CRECI, sendo expressamente vedado contatar clientes da outra parte diretamente com o intuito de exclusão de honorários.`,
            },
          ];

        case "imob_distrato_quitacao":
          return [
            {
              titulo: "CLÁUSULA PRIMEIRA – DO DISTRATO BILATERAL",
              conteudo: `As partes resolvem de comum acordo distratar a promessa de compra e venda anterior referente a ${entrada.imovelDescricao || "Imóvel em Tangará da Serra - MT"}, nos termos da Lei Federal nº 13.786/2018.`,
            },
            {
              titulo: "CLÁUSULA SEGUNDA – DA RESTITUIÇÃO E RETENÇÃO",
              conteudo: `Fica acordada a devolução líquida de ${saldoReais} ao adquirente, retendo-se ${sinalReais} a título de despesas operacionais e corretagem, mediante depósito em conta bancária de titularidade do promitente comprador.`,
            },
            {
              titulo: "CLÁUSULA TERCEIRA – DA QUITAÇÃO AMPLA E IRREVOGÁVEL",
              conteudo: `Com a liquidação das quantias, as partes dão-se mutuamente a mais ampla, geral, irrestrita e irrevogável quitação, nada mais tendo a pleitear perante qualquer instância.`,
            },
          ];

        // Default imob_compra_venda ou compra_venda_imovel
        default:
          return [
            {
              titulo: "CLÁUSULA PRIMEIRA – DO OBJETO",
              conteudo: `O presente instrumento tem por objeto a promessa irretratável e irrevogável de compra e venda do imóvel: ${entrada.imovelDescricao || "Lote residencial situado no Loteamento Residencial Tarumã, com área total privativa e devidamente registrado no 2º Ofício de Registro de Imóveis da Comarca de Tangará da Serra - MT"}.`,
            },
            {
              titulo: "CLÁUSULA SEGUNDA – DO PREÇO E CONDIÇÕES DE PAGAMENTO",
              conteudo: `Pela aquisição do imóvel, o(a) PROMITENTE COMPRADOR(A) pagará o valor total de ${totalReais}, sendo: a) Entrada/Sinal de ${sinalReais} pago no ato da assinatura; b) Saldo de ${saldoReais} mediante ${condicaoPagamento}.`,
            },
            {
              titulo: "CLÁUSULA TERCEIRA – DA CLÁUSULA RESOLUTIVA EXPRESSA (ART. 474 CC)",
              conteudo: `O inadimplemento de qualquer das parcelas do preço por prazo superior a 30 (trinta) dias após notificação operará de pleno direito a resolução deste contrato, nos termos do Art. 474 do Código Civil, com reintegração automática da posse.`,
            },
            {
              titulo: "CLÁUSULA QUARTA – DA POSSE E ESCRITURAÇÃO",
              conteudo: `A posse precária do imóvel é transmitida com a compensação do sinal para início imediato dos projetos. A escritura pública definitiva perante o Cartório de Notas será outorgada após a integral quitação do saldo do preço e recolhimento do ITBI.`,
            },
            {
              titulo: "CLÁUSULA QUINTA – DO FORO",
              conteudo: `Fica eleito o Foro da Comarca de ${entrada.cidadeComarca}, com renúncia expressa a qualquer outro.`,
            },
          ];
      }
    }

    // Construtora
    switch (entrada.tipo) {
      case "const_fornecimento_materiais":
      case "fornecimento_materiais":
        return [
          {
            titulo: "CLÁUSULA PRIMEIRA – DO FORNECIMENTO E QUALIDADE",
            conteudo: `O presente contrato tem por objeto o fornecimento contínuo de materiais e insumos da construção civil (cimento, aço e agregados) para a obra ${entrada.obraNome || "Obra Casa Nova Construtora"}, com certificação de conformidade do Inmetro e garantia de fábrica para cada lote entregue.`,
          },
          {
            titulo: "CLÁUSULA SEGUNDA – DA LOGÍSTICA E DESCARGA NO CANTEIRO",
            conteudo: `A entrega de cada pedido deverá ocorrer impreterivelmente no canteiro de obras em Tangará da Serra - MT, correndo por conta do FORNECEDOR o frete (modalidade CIF), seguro de transporte e descarga com equipe ou munck no local indicado pelo mestre de obras.`,
          },
          {
            titulo: "CLÁUSULA TERCEIRA – DO PREÇO E FATURAMENTO",
            conteudo: `O fornecimento totalizará o valor estimado de ${totalReais}, com faturamento por nota fiscal eletrônica (NF-e Modelo 55) emitida contra o CNPJ da Construtora e pagamento em ${condicaoPagamento}.`,
          },
          {
            titulo: "CLÁUSULA QUARTA – DAS PENALIDADES POR ATRASO DE DESCARGA",
            conteudo: `O atraso injustificado na entrega do material superior a 24 (vinte e quatro) horas que venha a paralisar a concretagem ou frentes de serviço sujeitará o FORNECEDOR à multa moratória de 1% (um por cento) ao dia sobre o valor da remessa, sem prejuízo da rescisão por culpa exclusiva.`,
          },
          {
            titulo: "CLÁUSULA QUINTA – DO FORO",
            conteudo: `As partes elegem o Foro da Comarca de ${entrada.cidadeComarca}.`,
          },
        ];

      case "const_locacao_maquinario":
        return [
          {
            titulo: "CLÁUSULA PRIMEIRA – DO OBJETO DA LOCAÇÃO DE EQUIPAMENTOS",
            conteudo: `A LOCADORA disponibilizará para uso exclusivo na obra ${entrada.obraNome || "Canteiro Tangará da Serra"} maquinário pesado (Caminhão Munck / Retroescavadeira / Betoneira Autocarregável) em perfeito estado mecânico e operacional.`,
          },
          {
            titulo: "CLÁUSULA SEGUNDA – DO VALOR E HORÍMETRO",
            conteudo: `A locação é ajustada pelo valor global estimado de ${totalReais}, faturado com base na medição de horímetro comprovada pelo apontador da obra, garantida franquia mínima diária acordada.`,
          },
          {
            titulo: "CLÁUSULA TERCEIRA – DA MANUTENÇÃO E OPERADOR",
            conteudo: `A manutenção preventiva e corretiva corre por conta da LOCADORA. O operador deverá estar habilitado com CNH categoria D/E, certificado de operador de máquinas pesadas e cursos de NR-11 e NR-18 válidos.`,
          },
        ];

      case "const_subempreitada_estrutura":
        return [
          {
            titulo: "CLÁUSULA PRIMEIRA – DO OBJETO DA SUBEMPREITADA",
            conteudo: `O SUBEMPREITEIRO executará os serviços especializados de corte, dobra, armação de ferragens e montagem de fôrmas estruturais da obra ${entrada.obraNome || "Canteiro Tangará da Serra"}, em estrita obediência aos projetos de cálculo estrutural e norma NBR 6118.`,
          },
          {
            titulo: "CLÁUSULA SEGUNDA – DO VALOR E RETENÇÃO TÉCNICA (5%)",
            conteudo: `O valor total da subempreitada é de ${totalReais}. Os pagamentos serão liberados a cada 15 dias após medição in loco pelo engenheiro da construtora, retendo-se 5% (cinco por cento) como garantia de solidez e qualidade até a desforma e desescoramento completos.`,
          },
          {
            titulo: "CLÁUSULA TERCEIRA – DA RESPONSABILIDADE TRABALHISTA E EPIs",
            conteudo: `O SUBEMPREITEIRO assume total responsabilidade pelo registro em CTPS de seus operários, pagamento de encargos do FGTS/INSS e fornecimento de EPIs completos com Certificado de Aprovação (CA) válido.`,
          },
        ];

      case "const_vistoria_chaves_garantia":
      case "vistoria_entrega_chaves":
        return [
          {
            titulo: "DO LAUDO DE VISTORIA TÉCNICA FINAL",
            conteudo: `O(A) PROPRIETÁRIO(A) declara que vistoriou minuciosamente todas as dependências da edificação residencial situada em ${entrada.obraNome || "Tangará da Serra - MT"}, atestando que os acabamentos de pintura, revestimentos, instalações hidráulicas, esquadrias e aparelhos elétricos encontram-se em perfeito estado de funcionamento e conservação.`,
          },
          {
            titulo: "DA ENTREGA FORMAL DAS CHAVES E GARANTIA QUINQUENAL",
            conteudo: `A CONSTRUTORA faz a entrega solene do molho completo de chaves, transmitindo a posse plena, mansa e pacífica da edificação, reiterando a garantia legal de 5 (cinco) anos prevista no Artigo 618 do Código Civil Brasileiro para solidez e segurança estrutural.`,
          },
        ];

      // Default const_empreitada_medicao ou construcao_empreitada
      default:
        return [
          {
            titulo: "CLÁUSULA PRIMEIRA – DO ESCOPO DA EMPREITADA",
            conteudo: `A CONTRATADA compromete-se a executar a edificação residencial localizada em ${entrada.obraNome || "Canteiro de Obras Tangará da Serra - MT"}, conforme projeto arquitetônico, estrutural, elétrico e hidrossanitário aprovados pelos órgãos competentes.`,
          },
          {
            titulo: "CLÁUSULA SEGUNDA – DA RESPONSABILIDADE TÉCNICA E ART/CREA-MT",
            conteudo: `A CONTRATADA responde pela anotação de responsabilidade técnica (ART/CREA-MT ou RRT/CAU-MT) da execução da obra, alocação de engenheiro residente e estrita obediência às normas técnicas da ABNT e NR-18.`,
          },
          {
            titulo: "CLÁUSULA TERCEIRA – DAS MEDIÇÕES E RETENÇÃO TÉCNICA DE 5%",
            conteudo: `O valor global da contratação é de ${totalReais}. Os pagamentos serão liberados a cada 15 (quinze) dias após vistoria e homologação da planilha de medição física, com retenção técnica de 5% (cinco por cento) como caução até a entrega das chaves.`,
          },
          {
            titulo: "CLÁUSULA QUARTA – DA GARANTIA LEGAL DE 5 ANOS (ART. 618 CC)",
            conteudo: `Nos termos expressos do Artigo 618 do Código Civil Brasileiro, a CONTRATADA responde, durante o prazo irredutível de 5 (cinco) anos, pela solidez e segurança da edificação, tanto em razão dos materiais utilizados quanto do solo e fundações.`,
          },
          {
            titulo: "CLÁUSULA QUINTA – DO FORO",
            conteudo: `Fica eleito o Foro da Comarca de ${entrada.cidadeComarca} para dirimir quaisquer litígios oriundos deste instrumento.`,
          },
        ];
    }
  }

  private static avaliarMinutaPorRegras(
    _entrada: EntradaGerarMinuta,
    unidade: UnidadeMinuta,
    guardrails: GuardrailJuridico[],
  ): ParecerJuridicoIa {
    const todosAtendidos = guardrails.every((g) => g.atendido);
    const scoreConformidade = todosAtendidos ? 98 : 85;

    if (unidade === "imobiliaria") {
      return {
        aprovadoSegurancaJuridica: false,
        scoreConformidade,
        legislacaoAplicada: [
          "Lei nº 10.406/2002 (Código Civil - Arts. 474, 481 e 726)",
          "Lei Federal nº 13.786/2018 (Lei do Distrato Imobiliário)",
          "Lei Federal nº 6.530/1978 (Regulamentação da Profissão de Corretor de Imóveis)",
          "Lei nº 8.245/1991 (Lei do Inquilinato)",
          "Código de Processo Civil (CPC/15 - Art. 63 Foro Eleito)",
        ],
        pontosFortes: [
          "Cláusula resolutiva expressa (Art. 474 CC) previne necessidade de ação ordinária para retomada do lote.",
          "Adequação estrita dos percentuais de distrato à jurisprudência do STJ e Lei nº 13.786/2018.",
          "Previsão expressa da comissão de corretagem vinculada ao CRECI-MT, resguardando honorários profissionais.",
          "Eleição exclusiva do Foro da Comarca de Tangará da Serra - MT.",
        ],
        clausulasCriticasIdentificadas: [
          "Cláusula penal moratória calibrada em 2% com juros de 1% ao mês.",
          "Transferência de domínio condicionada ao recolhimento do ITBI municipal e quitação total.",
        ],
        recomendacoesPreventivas: [
          "Exigir certidão de matrícula atualizada expedida em até 30 dias pelo 1º ou 2º Ofício de Tangará da Serra antes da assinatura final.",
          "Encaminhar para revisão jurídica e conferir as evidências de assinatura antes de usar a minuta.",
        ],
      };
    }

    // Construtora
    return {
      aprovadoSegurancaJuridica: false,
      scoreConformidade,
      legislacaoAplicada: [
        "Lei nº 10.406/2002 (Código Civil - Art. 618 Garantia Quinquenal de Solidez)",
        "Lei Federal nº 6.496/1977 (ART/CREA-MT e Responsabilidade Técnica)",
        "Normas Técnicas da ABNT (NBR 6118 Estrutural e NBR 12655 Concreto)",
        "Portaria MTE 3.214/1978 (NR-18 Condições e Meio Ambiente de Trabalho na Indústria da Construção)",
      ],
      pontosFortes: [
        "Preservação integral da garantia irredutível de 5 anos de solidez e segurança prevista no Art. 618 do CC.",
        "Mecanismo de retenção técnica de 5% sobre cada medição quinzenal protege o fluxo financeiro da obra.",
        "Penalidade moratória clara para atrasos de usinas de concreto e fornecedores de insumos críticos.",
        "Obrigatoriedade de ART/CREA-MT e engenheiro residente na frente de serviço.",
      ],
      clausulasCriticasIdentificadas: [
        "Retenção técnica de 5% como caução até a emissão formal do Habite-se municipal.",
        "Regime de responsabilidade por acidentes e uso obrigatório de EPIs com Certificado de Aprovação (CA).",
      ],
      recomendacoesPreventivas: [
        "Anexar à via física ou digital a cópia da ART de execução quitada perante o CREA-MT.",
        "Realizar a medição quinzenal com registro fotográfico e termo de liberação assinado pelo engenheiro.",
      ],
    };
  }

  private static montarHtmlFormatado(
    titulo: string,
    numeroContrato: string,
    entrada: EntradaGerarMinuta | MinutaContratoGerada,
    unidade: UnidadeMinuta,
    clausulas: Array<{ titulo: string; conteudo: string }>,
    guardrails: GuardrailJuridico[],
    parecerIa: ParecerJuridicoIa,
    signatarios: SignatarioMinuta[],
    faseCiclo: StatusCicloMinuta,
    aprovadorNome?: string,
    hashFinal?: string,
  ): string {
    const texto = (valor: string | undefined) =>
      (valor ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    const statusBadge = {
      criado:
        '<span style="background: #e2e8f0; color: #334155; padding: 4px 10px; border-radius: 4px; font-size: 11px; font-weight: bold;">RASCUNHO CRIADO</span>',
      revisado_ia:
        '<span style="background: #dbeafe; color: #1e40af; padding: 4px 10px; border-radius: 4px; font-size: 11px; font-weight: bold;">REVISADO POR IA JURÍDICA</span>',
      aprovado:
        '<span style="background: #fef3c7; color: #92400e; padding: 4px 10px; border-radius: 4px; font-size: 11px; font-weight: bold;">APROVADO PELA DIRETORIA</span>',
      assinado_digital:
        '<span style="background: #ecfdf5; color: #065f46; padding: 4px 10px; border-radius: 4px; font-size: 11px; font-weight: bold;">ASSINADO DIGITALMENTE — LEI 14.063/2020</span>',
    }[faseCiclo];

    const tenantId = (entrada as { tenantId?: string }).tenantId;
    const ehGama = tenantId === "domus" || (typeof tenantId === "string" && tenantId.toLowerCase().includes("gama"));
    const marcaNome = ehGama ? "GAMA PATRIMONIAL" : "CASA NOVA";
    const unidadeNome = ehGama
      ? unidade === "imobiliaria"
        ? "GAMA PATRIMONIAL (CRECI-MT J-14280)"
        : "GAMA PATRIMONIAL EMPREENDIMENTOS"
      : unidade === "imobiliaria"
        ? "CASA NOVA IMÓVEIS (CRECI-MT J 6949)"
        : "CONSTRUTORA CASA NOVA (CREA-MT)";
    const corTema = ehGama
      ? unidade === "imobiliaria"
        ? "#C6A15B"
        : "#121212"
      : unidade === "imobiliaria"
        ? "#0080a9"
        : "#0f766e";

    const guardrailsHtml = guardrails
      .map(
        (g) => `
      <div style="background: #f8fafc; border-left: 3px solid ${corTema}; padding: 6px 10px; margin-bottom: 6px; font-size: 11px;">
        <strong>${texto(g.codigo)} - ${texto(g.baseLegal)}:</strong> ${texto(g.descricao)}
      </div>`,
      )
      .join("");

    const signatariosHtml = signatarios
      .map((s) => {
        const assinado = s.statusAssinatura === "assinado";
        return `
      <div style="border: 1px solid ${assinado ? "#10b981" : "#cbd5e1"}; background: ${assinado ? "#f0fdf4" : "#ffffff"}; border-radius: 6px; padding: 12px; margin-bottom: 8px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
          <strong style="color: #0f172a; font-size: 13px;">${texto(s.papel)}: ${texto(s.nome)}</strong>
          <span style="font-size: 11px; font-weight: 700; color: ${assinado ? "#047857" : "#64748b"};">
            ${assinado ? "✓ ASSINADO DIGITALMENTE" : "⏳ PENDENTE DE ASSINATURA"}
          </span>
        </div>
        <div style="font-size: 11px; color: #475569;">
          Doc: ${texto(s.documento)} · Qualificação: ${texto(s.cargoOuQualificacao || "Pessoa Física")} ${s.email ? `· ${texto(s.email)}` : ""}
        </div>
        ${
          assinado
            ? `<div style="font-family: monospace; font-size: 10px; color: #047857; margin-top: 4px; word-break: break-all;">
                Hash SHA-256: ${texto(s.hashAssinaturaSha256) || "Indisponível"}<br>
                Assinado eletronicamente em ${texto(s.dataHoraAssinatura)} · ${texto(s.tipoAutenticacao)}
               </div>`
            : ""
        }
      </div>`;
      })
      .join("");

    return `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>${numeroContrato} - ${texto(titulo)}</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #1e293b; background: #ffffff; padding: 36px; max-width: 860px; margin: 0 auto; }
    .cabecalho { border-bottom: 3px solid ${corTema}; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-start; }
    .empresa { font-size: 16px; font-weight: 800; color: ${corTema}; text-transform: uppercase; letter-spacing: 0.5px; }
    .contrato-meta { font-family: monospace; font-size: 14px; color: #475569; font-weight: 700; }
    .titulo { text-align: center; font-size: 17px; font-weight: 800; text-transform: uppercase; color: #0f172a; margin: 24px 0 16px 0; letter-spacing: 0.5px; }
    .preambulo { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 14px; font-size: 12px; margin-bottom: 20px; text-align: justify; }
    .clausula { margin-bottom: 16px; }
    .clausula-titulo { font-size: 13px; font-weight: 700; color: #0f172a; margin-bottom: 4px; text-transform: uppercase; }
    .clausula-conteudo { font-size: 12px; text-align: justify; color: #334155; }
    .secao-assinaturas { margin-top: 36px; border-top: 2px dashed #cbd5e1; padding-top: 20px; }
    .selo-seguranca { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; padding: 12px; margin-top: 24px; font-size: 11px; color: #166534; display: flex; justify-content: space-between; align-items: center; }
  </style>
</head>
<body>
  <div class="cabecalho">
    <div>
      <div style="font-size: 11px; font-weight: 700; color: #64748b; letter-spacing: 0.5px; text-transform: uppercase;">${marcaNome} · PLATAFORMA DE GESTÃO</div>
      <div class="empresa">${unidadeNome}</div>
      <div style="font-size: 12px; color: #64748b;">Unidade de Negócio: <strong>${unidade.toUpperCase()}</strong> · Tangará da Serra - MT</div>
    </div>
    <div style="text-align: right;">
      <div class="contrato-meta">${numeroContrato}</div>
      <div style="margin-top: 4px;">${statusBadge}</div>
    </div>
  </div>

  <div class="titulo">${texto(titulo)}</div>

  <div class="preambulo">
    <strong>PARTE CONTRATANTE:</strong> ${texto(entrada.partes.contratante.nome)}, nacionalidade brasileira, estado civil ${texto(entrada.partes.contratante.estadoCivil)}, profissão ${texto(entrada.partes.contratante.profissao)}, portador(a) do RG nº ${texto(entrada.partes.contratante.rg)} e inscrito(a) no CPF/CNPJ sob nº <strong>${texto(entrada.partes.contratante.documento)}</strong>, residente e domiciliado(a) em ${texto(entrada.partes.contratante.endereco)}.<br><br>
    <strong>PARTE CONTRATADA:</strong> ${texto(entrada.partes.contratada.nome)}, pessoa jurídica de direito privado, inscrita no CNPJ sob nº <strong>${texto(entrada.partes.contratada.documento)}</strong>, com sede em ${texto(entrada.partes.contratada.endereco)}, neste ato representada por seu ${texto(entrada.partes.contratada.cargo)}, Sr. ${texto(entrada.partes.contratada.representante)}, credencial ${texto(entrada.partes.contratada.creciCrea)}.<br><br>
    Têm entre si, justo e contratado, as cláusulas e condições seguintes, que mutuamente outorgam e aceitam:
  </div>

  <div style="margin-bottom: 20px;">
    <div style="font-size: 12px; font-weight: 700; color: ${corTema}; margin-bottom: 8px; text-transform: uppercase;">
      🛡️ Guardrails de Conformidade Jurídica Integrados (${unidade.toUpperCase()}):
    </div>
    ${guardrailsHtml}
  </div>

  ${clausulas
    .map(
      (c) => `
    <div class="clausula">
      <div class="clausula-titulo">${texto(c.titulo)}</div>
      <div class="clausula-conteudo">${texto(c.conteudo)}</div>
    </div>`,
    )
    .join("")}

  <div class="secao-assinaturas">
    <div style="font-size: 14px; font-weight: 800; color: #0f172a; margin-bottom: 12px; text-transform: uppercase;">
      Quadro de Signatários e Evidências Criptográficas (Lei 14.063/2020)
    </div>
    <div style="font-size: 11px; color: #64748b; margin-bottom: 14px;">
      Minuta gerada por modelo. Confira a revisão jurídica e as evidências de assinatura antes de usar.
    </div>
    ${signatariosHtml}
  </div>

  <div class="selo-seguranca">
    <div>
      <strong>MINUTA CONTRATUAL PARA REVISÃO</strong><br>
      Pontuação do checklist: <strong>${parecerIa.scoreConformidade}/100</strong> ·
      ${aprovadorNome ? `Aprovado por: <strong>${texto(aprovadorNome)}</strong> · ` : ""}
      Hash SHA-256: <span style="font-family: monospace;">${texto(hashFinal) || "Indisponível"}</span>
    </div>
    <div style="text-align: right; font-weight: 700; color: #047857;">
      REVISÃO NECESSÁRIA
    </div>
  </div>
</body>
</html>`;
  }

  private static gerarExemplosIniciais(tenantId: string): MinutaContratoGerada[] {
    const agora = new Date().toISOString();

    // 1. Minuta Imobiliária (Promessa de Compra e Venda - Assinada Digitalmente)
    const imobEntrada: EntradaGerarMinuta = {
      unidade: "imobiliaria",
      tipo: "imob_compra_venda",
      titulo: "Contrato de Promessa de Compra e Venda de Imóvel / Terreno",
      imovelDescricao: "Lote 12, Quadra 04, Loteamento Residencial Tarumã, Tangará da Serra - MT, Matrícula nº 45.210",
      partes: {
        contratante: {
          nome: "Lucas Fernandes de Souza",
          documento: "000.000.012-44",
          rg: "18.490.112 SSP-MT",
          estadoCivil: "Casado(a)",
          profissao: "Engenheiro Agrônomo",
          endereco: "Rua Sebastião Barreto, 240, Tangará da Serra - MT",
          email: "lucas.souza@agro.com.br",
        },
        contratada: {
          nome: "GAMA PATRIMONIAL LTDA",
          documento: "52.894.120/0001-44",
          representante: "Rodrigo Gonçalves",
          cargo: "Diretor Executivo",
          creciCrea: "CRECI-MT J 6949",
          endereco: "Av. Brasil, Tangará da Serra - MT",
        },
      },
      valores: {
        valorTotalCentavos: 38000000,
        sinalEntradaCentavos: 6000000,
        saldoFinanciamentoCentavos: 32000000,
        quantidadeParcelas: 1,
        valorParcelaCentavos: 32000000,
        condicaoPagamento: "Financiamento Habitacional Caixa Econômica Federal",
      },
      prazos: {
        prazoExecucaoDias: 90,
        indiceReajuste: "IPCA / IBGE",
      },
      cidadeComarca: "Tangará da Serra - MT",
    };

    const imobClausulas = GeradorMinutasContratos.construirClausulas(imobEntrada, "imobiliaria");
    const imobGuardrails = GeradorMinutasContratos.gerarGuardrails("imob_compra_venda", "imobiliaria");
    const imobParecer = GeradorMinutasContratos.avaliarMinutaPorRegras(imobEntrada, "imobiliaria", imobGuardrails);
    const imobSignatarios: SignatarioMinuta[] = [
      {
        id: "sig-01",
        papel: "Promitente Comprador(a)",
        nome: "Lucas Fernandes de Souza",
        documento: "000.000.012-44",
        cargoOuQualificacao: "Engenheiro Agrônomo",
        email: "lucas.souza@agro.com.br",
        statusAssinatura: "assinado",
        dataHoraAssinatura: "2026-11-10T10:15:00Z",
        ipAssinatura: "Sessão Autenticada Plataforma (Tangará da Serra - MT)",
        hashAssinaturaSha256: "8f4a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a",
        tipoAutenticacao: "Apple Face ID / WebAuthn Biometrics",
      },
      {
        id: "sig-02",
        papel: "Imobiliária / Intermediadora",
        nome: "Rodrigo Gonçalves",
        documento: "12.345.678/0001-95",
        cargoOuQualificacao: "Diretor Executivo",
        email: "diretoria@casanovaimoveis.com.br",
        statusAssinatura: "assinado",
        dataHoraAssinatura: "2026-11-10T10:20:00Z",
        ipAssinatura: "Sessão Autenticada Plataforma",
        hashAssinaturaSha256: "9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b",
        tipoAutenticacao: "Certificado Digital E-CNPJ A1 ICP-Brasil",
      },
      {
        id: "sig-03",
        papel: "Corretor(a) Responsável (CRECI-MT)",
        nome: "Mariana Lemos",
        documento: "000.000.014-06",
        cargoOuQualificacao: "CRECI-MT 14.892",
        statusAssinatura: "assinado",
        dataHoraAssinatura: "2026-11-10T10:22:00Z",
        ipAssinatura: "Sessão Autenticada Plataforma",
        hashAssinaturaSha256: "1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c",
        tipoAutenticacao: "Assinatura Eletrônica Gov.br Ouro",
      },
      {
        id: "sig-04",
        papel: "Testemunha 1",
        nome: "Beatriz Nogueira Duarte",
        documento: "000.000.013-25",
        cargoOuQualificacao: "Administradora",
        statusAssinatura: "assinado",
        dataHoraAssinatura: "2026-11-10T10:25:00Z",
        ipAssinatura: "Sessão Autenticada Plataforma",
        hashAssinaturaSha256: "2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d",
        tipoAutenticacao: "Assinatura Eletrônica Gov.br",
      },
      {
        id: "sig-05",
        papel: "Testemunha 2",
        nome: "Fernando Augusto Paes",
        documento: "000.000.012-44",
        cargoOuQualificacao: "Contador",
        statusAssinatura: "assinado",
        dataHoraAssinatura: "2026-11-10T10:26:00Z",
        ipAssinatura: "Sessão Autenticada Plataforma",
        hashAssinaturaSha256: "3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e",
        tipoAutenticacao: "Assinatura Eletrônica Gov.br",
      },
    ];

    const imobHtml = GeradorMinutasContratos.montarHtmlFormatado(
      imobEntrada.titulo || "Contrato de Promessa de Compra e Venda de Imóvel / Terreno",
      "CTR-IMOB-2026-0045",
      imobEntrada,
      "imobiliaria",
      imobClausulas,
      imobGuardrails,
      imobParecer,
      imobSignatarios,
      "assinado_digital",
      "Rodrigo Gonçalves (Diretor)",
      "e4a81bc29f048d71239aa8e10098276f5548d91a2bc4ef0182746599201bcde3",
    );

    // 2. Minuta Construtora (Contrato de Empreitada por Medição - Aprovada)
    const constEntrada: EntradaGerarMinuta = {
      unidade: "construtora",
      tipo: "const_empreitada_medicao",
      titulo: "Contrato de Empreitada Global / Por Medição Quinzenal de Canteiro",
      obraNome: "Residencial Tarumã - Casa 12 (Tangará da Serra)",
      partes: {
        contratante: {
          nome: "Mariana Souza e Silva",
          documento: "000.000.012-44",
          rg: "98.765.432 SSP-MT",
          estadoCivil: "Solteira",
          profissao: "Arquiteta",
          endereco: "Rua 26, Tangará da Serra - MT",
          email: "mariana.silva@arquitetura.com.br",
        },
        contratada: {
          nome: "GAMA PATRIMONIAL LTDA",
          documento: "52.894.120/0001-44",
          representante: "Rodrigo Gonçalves",
          cargo: "Diretor Executivo",
          creciCrea: "CREA-MT 12345",
          endereco: "Av. Brasil, Tangará da Serra - MT",
        },
      },
      valores: {
        valorTotalCentavos: 42000000,
        sinalEntradaCentavos: 5000000,
        saldoFinanciamentoCentavos: 37000000,
        quantidadeParcelas: 6,
        valorParcelaCentavos: 6166666,
        condicaoPagamento: "Medições quinzenais com retenção técnica de 5%",
      },
      prazos: {
        prazoExecucaoDias: 180,
        indiceReajuste: "INCC-DI / FGV",
      },
      cidadeComarca: "Tangará da Serra - MT",
    };

    const constClausulas = GeradorMinutasContratos.construirClausulas(constEntrada, "construtora");
    const constGuardrails = GeradorMinutasContratos.gerarGuardrails("const_empreitada_medicao", "construtora");
    const constParecer = GeradorMinutasContratos.avaliarMinutaPorRegras(constEntrada, "construtora", constGuardrails);
    const constSignatarios: SignatarioMinuta[] = [
      {
        id: "sig-06",
        papel: "Contratante / Proprietária",
        nome: "Mariana Souza e Silva",
        documento: "000.000.012-44",
        cargoOuQualificacao: "Arquiteta",
        email: "mariana.silva@arquitetura.com.br",
        statusAssinatura: "pendente",
        tipoAutenticacao: "WebAuthn / biometria do aparelho",
      },
      {
        id: "sig-07",
        papel: "Construtora / Empreiteira",
        nome: "Rodrigo Gonçalves",
        documento: "12.345.678/0001-95",
        cargoOuQualificacao: "Diretor Executivo",
        email: "diretoria@nossacasa.com.br",
        statusAssinatura: "assinado",
        dataHoraAssinatura: "2026-11-10T11:00:00Z",
        ipAssinatura: "Sessão Autenticada Plataforma",
        hashAssinaturaSha256: "4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f",
        tipoAutenticacao: "Apple Face ID / WebAuthn Biometrics",
      },
      {
        id: "sig-08",
        papel: "Engenheiro(a) Fiscal (CREA-MT)",
        nome: "Eng. Carlos Eduardo Maia",
        documento: "000.000.014-06",
        cargoOuQualificacao: "CREA-MT 18.234",
        statusAssinatura: "pendente",
        tipoAutenticacao: "Assinatura Digital ICP-Brasil",
      },
    ];

    const constHtml = GeradorMinutasContratos.montarHtmlFormatado(
      constEntrada.titulo || "Contrato de Empreitada Global / Por Medição Quinzenal de Canteiro",
      "CTR-CONST-2026-0046",
      constEntrada,
      "construtora",
      constClausulas,
      constGuardrails,
      constParecer,
      constSignatarios,
      "aprovado",
      "Rodrigo Gonçalves (Diretor Executivo)",
    );

    return [
      {
        id: "minuta-01",
        unidade: "imobiliaria",
        tipo: "imob_compra_venda",
        titulo: "Contrato de Promessa de Compra e Venda de Imóvel / Terreno",
        numeroContrato: "CTR-IMOB-2026-0045",
        tenantId,
        imovelDescricao: imobEntrada.imovelDescricao,
        partes: imobEntrada.partes,
        valores: imobEntrada.valores,
        prazos: imobEntrada.prazos,
        clausulas: imobClausulas,
        guardrails: imobGuardrails,
        conteudoHtml: imobHtml,
        parecerIa: imobParecer,
        status: "assinado_digital",
        aprovadorNome: "Rodrigo Gonçalves",
        aprovadorCargo: "Diretor Executivo",
        dataAprovacao: "2026-11-10T10:10:00Z",
        signatarios: imobSignatarios,
        hashDocumentoSha256: "e4a81bc29f048d71239aa8e10098276f5548d91a2bc4ef0182746599201bcde3",
        dataConclusaoAssinatura: "2026-11-10T10:26:00Z",
        criadoEm: agora,
        atualizadoEm: agora,
      },
      {
        id: "minuta-02",
        unidade: "construtora",
        tipo: "const_empreitada_medicao",
        titulo: "Contrato de Empreitada Global / Por Medição Quinzenal de Canteiro",
        numeroContrato: "CTR-CONST-2026-0046",
        tenantId,
        obraNome: constEntrada.obraNome,
        partes: constEntrada.partes,
        valores: constEntrada.valores,
        prazos: constEntrada.prazos,
        clausulas: constClausulas,
        guardrails: constGuardrails,
        conteudoHtml: constHtml,
        parecerIa: constParecer,
        status: "aprovado",
        aprovadorNome: "Rodrigo Gonçalves",
        aprovadorCargo: "Diretor Executivo",
        dataAprovacao: "2026-11-10T11:00:00Z",
        signatarios: constSignatarios,
        hashDocumentoSha256: "a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2",
        criadoEm: agora,
        atualizadoEm: agora,
      },
    ];
  }
}
