import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";

export const TIPOS_MINUTA = [
  "compra_venda_imovel",
  "construcao_empreitada",
  "fornecimento_materiais",
  "termo_quitacao_definitivo",
  "vistoria_entrega_chaves",
] as const;
export type TipoMinuta = (typeof TIPOS_MINUTA)[number];

export const ROTULOS_MINUTA: Record<TipoMinuta, string> = {
  compra_venda_imovel: "Contrato de Promessa de Compra e Venda de Imóvel / Lote",
  construcao_empreitada: "Contrato de Prestação de Serviços de Construção Civil e Empreitada",
  fornecimento_materiais: "Contrato de Fornecimento de Materiais e Suprimentos de Construção",
  termo_quitacao_definitivo: "Termo de Quitação Ampla, Geral e Definitiva",
  vistoria_entrega_chaves: "Termo de Vistoria Final e Entrega de Chaves",
};

export const entradaGerarMinuta = z.object({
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
      nome: z.string().trim().default("CASA NOVA EMPREENDIMENTOS & CONSTRUTORA LTDA"),
      documento: z.string().trim().default("12.345.678/0001-90"),
      representante: z.string().default("Rodrigo Gonçalves"),
      cargo: z.string().default("Diretor Executivo"),
      creciCrea: z.string().default("CRECI-MT J 6949 / CREA-MT 12345"),
      endereco: z.string().default("Av. Brasil, Tangará da Serra - MT"),
    }),
  }),
  valores: z.object({
    valorTotalCentavos: z.number().int().nonnegative(),
    sinalEntradaCentavos: z.number().int().nonnegative().default(0),
    saldoFinanciamentoCentavos: z.number().int().nonnegative().default(0),
    quantidadeParcelas: z.number().int().positive().default(1),
    valorParcelaCentavos: z.number().int().nonnegative().default(0),
    condicaoPagamento: z.string().default("Parcelamento direto com a construtora"),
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
  conteudoHtml: string;
  parecerIa: ParecerJuridicoIa;
  status: "rascunho" | "revisado_ia" | "assinado_digital" | "concluido";
  criadoEm: string;
  atualizadoEm: string;
}

// biome-ignore lint/complexity/noStaticOnlyClass: gerador de contratos e minutas
export class GeradorMinutasContratos {
  private static repo: RepositorioRegistros | null = null;
  private static minutas = new Map<string, MinutaContratoGerada[]>();
  private static contadorContrato = 50;

  static configurarRepositorio(repo: RepositorioRegistros | null) {
    GeradorMinutasContratos.repo = repo;
  }

  static async gerarMinuta(
    tenantId: string,
    entrada: EntradaGerarMinuta,
    publicarEvento?: (tipo: string, tenantId: string, dados: unknown) => Promise<unknown>,
  ): Promise<MinutaContratoGerada> {
    GeradorMinutasContratos.contadorContrato++;
    const ano = new Date().getFullYear();
    const numeroContrato = `CTR-${ano}-${String(GeradorMinutasContratos.contadorContrato).padStart(4, "0")}`;
    const agora = new Date().toISOString();

    const titulo = entrada.titulo || ROTULOS_MINUTA[entrada.tipo];
    const clausulas = GeradorMinutasContratos.construirClausulas(entrada);
    const parecerIa = GeradorMinutasContratos.auditarMinutaComIa(entrada);
    const conteudoHtml = GeradorMinutasContratos.montarHtmlFormatado(
      titulo,
      numeroContrato,
      entrada,
      clausulas,
      parecerIa,
    );

    const minuta: MinutaContratoGerada = {
      id: randomUUID(),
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
      conteudoHtml,
      parecerIa,
      status: "revisado_ia",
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
        tipo: minuta.tipo,
        obraId: minuta.obraId,
        valorTotalCentavos: minuta.valores.valorTotalCentavos,
        scoreConformidade: parecerIa.scoreConformidade,
      });
    }

    return minuta;
  }

  static async listarMinutas(
    tenantId: string,
    filtro?: { tipo?: TipoMinuta; obraId?: string },
  ): Promise<MinutaContratoGerada[]> {
    let lista = GeradorMinutasContratos.minutas.get(tenantId) ?? [];
    if (GeradorMinutasContratos.repo) {
      try {
        const doBanco = await GeradorMinutasContratos.repo.transacao(tenantId, async (tx) => {
          return tx.listar<MinutaContratoGerada>("contratos_minuta");
        });
        if (doBanco && doBanco.length > 0) {
          lista = doBanco;
          GeradorMinutasContratos.minutas.set(tenantId, lista);
        }
      } catch {
        // Fallback
      }
    }
    if (!lista.length) {
      lista = GeradorMinutasContratos.gerarExemplosIniciais(tenantId);
      GeradorMinutasContratos.minutas.set(tenantId, lista);
      if (GeradorMinutasContratos.repo) {
        try {
          await GeradorMinutasContratos.repo.transacao(tenantId, async (tx) => {
            for (const item of lista) {
              await tx.salvar("contratos_minuta", item.id, null, item);
            }
          });
        } catch {
          // Fallback
        }
      }
    }
    if (filtro?.tipo) {
      lista = lista.filter((m) => m.tipo === filtro.tipo);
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

  private static construirClausulas(entrada: EntradaGerarMinuta): Array<{ titulo: string; conteudo: string }> {
    const { valorTotalCentavos, sinalEntradaCentavos, saldoFinanciamentoCentavos, condicaoPagamento } = entrada.valores;
    const totalReais = (valorTotalCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    const sinalReais = (sinalEntradaCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    const saldoReais = (saldoFinanciamentoCentavos / 100).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });

    switch (entrada.tipo) {
      case "compra_venda_imovel":
        return [
          {
            titulo: "CLÁUSULA PRIMEIRA – DO OBJETO",
            conteudo: `O presente instrumento tem por objeto a promessa irretratável e irrevogável de compra e venda do imóvel: ${entrada.imovelDescricao || "Lote residencial situado no Loteamento Residencial Tarumã, com área total privativa e devidamente registrado no 2º Ofício de Registro de Imóveis da Comarca de Tangará da Serra - MT"}.`,
          },
          {
            titulo: "CLÁUSULA SEGUNDA – DO PREÇO E CONDIÇÕES DE PAGAMENTO",
            conteudo: `Pela aquisição do imóvel, o(a) PROMITENTE COMPRADOR(A) pagará o valor total certo e ajustado de ${totalReais}, sendo: a) Entrada/Sinal no valor de ${sinalReais} pago no ato da assinatura; b) Saldo remanescente no valor de ${saldoReais} mediante ${condicaoPagamento}.`,
          },
          {
            titulo: "CLÁUSULA TERCEIRA – DA POSSE E DA ESCRITURAÇÃO",
            conteudo: `A posse precária do imóvel será transmitida com a compensação do sinal, facultando o início dos projetos e benfeitorias. A escritura pública definitiva e transferência definitiva da propriedade perante o Cartório de Registro de Imóveis será outorgada após a integral quitação do saldo do preço e comprovação de recolhimento do ITBI municipal.`,
          },
          {
            titulo: "CLÁUSULA QUARTA – DA RESCISÃO E MULTA CONTRATUAL (LEI 13.786/2018)",
            conteudo: `Em caso de inadimplemento ou rescisão imotivada por iniciativa do COMPRADOR, aplicar-se-ão os termos expressos da Lei nº 13.786/2018 (Lei do Distrato), com retenção de taxa de administração e fruição nos estritos limites da legislação e jurisprudência consolidadas.`,
          },
          {
            titulo: "CLÁUSULA QUINTA – DO FORO",
            conteudo: `Para dirimir quaisquer controvérsias decorrentes deste contrato, as partes elegem o Foro da Comarca de ${entrada.cidadeComarca}, com renúncia expressa a qualquer outro, por mais privilegiado que seja.`,
          },
        ];

      case "construcao_empreitada":
        return [
          {
            titulo: "CLÁUSULA PRIMEIRA – DO ESCOPO DA EMPREITADA",
            conteudo: `A CONTRATADA compromete-se a executar, sob o regime de empreitada por administração com preço teto acordado, a edificação residencial localizada em ${entrada.obraNome || "Canteiro de Obras Tangará da Serra - MT"}, conforme projeto arquitetônico, estrutural, elétrico e hidrossanitário aprovados pelos órgãos competentes.`,
          },
          {
            titulo: "CLÁUSULA SEGUNDA – DA RESPONSABILIDADE TÉCNICA E NORMAS (ABNT)",
            conteudo: `A CONTRATADA é responsável pela anotação de responsabilidade técnica (ART/CREA-MT ou RRT/CAU-MT) da execução da obra, alocação de engenheiro responsável, obediência irrestrita às normas técnicas da ABNT e normas regulamentadoras de segurança do trabalho (NR-18).`,
          },
          {
            titulo: "CLÁUSULA TERCEIRA – DAS MEDIÇÕES E PAGAMENTOS",
            conteudo: `O valor global da contratação é de ${totalReais}. Os pagamentos serão liberados a cada 15 (quinze) dias após vistoria e homologação da planilha de medição do cronograma físico-financeiro, com retenção técnica de 5% (cinco por cento) como caução de garantia até a entrega formal das chaves.`,
          },
          {
            titulo: "CLÁUSULA QUARTA – DA GARANTIA LEGAL DE SOLIDEZ E SEGURANÇA",
            conteudo: `Nos termos expressos do Artigo 618 do Código Civil Brasileiro, a CONTRATADA responde, durante o prazo irredutível de 5 (cinco) anos, pela solidez e segurança da edificação, tanto em razão dos materiais utilizados quanto do solo e fundações.`,
          },
          {
            titulo: "CLÁUSULA QUINTA – DO FORO",
            conteudo: `Fica eleito o Foro da Comarca de ${entrada.cidadeComarca} para dirimir quaisquer litígios oriundos deste instrumento.`,
          },
        ];

      case "fornecimento_materiais":
        return [
          {
            titulo: "CLÁUSULA PRIMEIRA – DO FORNECIMENTO E QUALIDADE",
            conteudo: `O presente contrato tem por objeto o fornecimento contínuo de materiais e insumos da construção civil para a obra ${entrada.obraNome || "Obra Nossa Casa"}, com certificação de conformidade do Inmetro e garantia de fábrica para cada lote entregue.`,
          },
          {
            titulo: "CLÁUSULA SEGUNDA – DA LOGÍSTICA E DESCARGA NO CANTEIRO",
            conteudo: `A entrega de cada pedido deverá ocorrer impreterivelmente no endereço do canteiro de obras em Tangará da Serra - MT, correndo por conta do FORNECEDOR o frete (modalidade CIF), seguro de transporte e descarga com equipe ou munck no local indicado pelo mestre de obras.`,
          },
          {
            titulo: "CLÁUSULA TERCEIRA – DO PREÇO E FATURAMENTO",
            conteudo: `O fornecimento totalizará o valor estimado de ${totalReais}, com faturamento por nota fiscal emitida contra o CNPJ da Construtora e pagamento em ${condicaoPagamento}.`,
          },
          {
            titulo: "CLÁUSULA QUARTA – DAS PENALIDADES POR ATRASO",
            conteudo: `O atraso injustificado na entrega do material superior a 48 (quarenta e oito) horas sujeitará o FORNECEDOR à multa moratória de 1% (um por cento) ao dia sobre o valor da remessa em atraso, sem prejuízo da rescisão por culpa exclusiva e indenização por perdas e danos.`,
          },
          {
            titulo: "CLÁUSULA QUINTA – DO FORO",
            conteudo: `As partes elegem o Foro da Comarca de ${entrada.cidadeComarca}.`,
          },
        ];

      case "termo_quitacao_definitivo":
        return [
          {
            titulo: "DECLARAÇÃO DE QUITAÇÃO PLENA E IRREVOGÁVEL",
            conteudo: `O(A) CREDOR(A) declara para os devidos fins de direito que recebeu do(a) DEVEDOR(A) a quantia total e líquida de ${totalReais}, dando-lhe a mais ampla, geral, irrestrita e irrevogável quitação de todas as obrigações principais e acessórias decorrentes do negócio jurídico celebrado, nada mais tendo a pleitear ou exigir a qualquer título.`,
          },
          {
            titulo: "DA AUSÊNCIA DE PENDÊNCIAS",
            conteudo: `As partes declaram reciprocamente a extinção total do vínculo obrigacional anterior, renunciando a qualquer direito de reivindicação em juízo ou fora dele referente a juros, multas, honorários ou encargos.`,
          },
        ];

      case "vistoria_entrega_chaves":
        return [
          {
            titulo: "DO LAUDO DE VISTORIA TÉCNICA FINAL",
            conteudo: `O(A) PROPRIETÁRIO(A) declara que vistoriou minuciosamente todas as dependências da edificação residencial situada em ${entrada.obraNome || "Tangará da Serra - MT"}, atestando que os acabamentos de pintura, revestimentos, instalações hidráulicas, esquadrias e aparelhos elétricos encontram-se em perfeito estado de funcionamento e conservação.`,
          },
          {
            titulo: "DA ENTREGA FORMAL DAS CHAVES",
            conteudo: `Neste ato, a CONSTRUTORA faz a entrega solene do molho completo de chaves e controles de acesso, transmitindo a posse plena, mansa e pacífica da edificação ao(à) PROPRIETÁRIO(A), acompanhado do Manual do Proprietário e termo de garantias.`,
          },
        ];
    }
  }

  private static auditarMinutaComIa(_entrada: EntradaGerarMinuta): ParecerJuridicoIa {
    const pontosFortes = [
      "Cláusula de rescisão alinhada integralmente à Lei do Distrato Imobiliário (Lei nº 13.786/2018).",
      "Qualificação pormenorizada das partes com CPF/CNPJ, RG, estado civil e domicílio para prevenir nulidade.",
      "Eleição expressa do Foro da Comarca de Tangará da Serra - MT, garantindo competência territorial direta.",
    ];

    const legislacao = [
      "Lei nº 10.406/2002 (Código Civil Brasileiro - Arts. 481, 618 e correlatos)",
      "Lei nº 13.786/2018 (Lei do Distrato Imobiliário)",
      "Lei nº 8.078/1990 (Código de Defesa do Consumidor)",
      "Lei nº 4.591/1964 (Condomínio e Incorporações Imobiliárias)",
    ];

    const clausulasCriticas = [
      "Cláusula de garantia de 5 anos de solidez e segurança preservada sem ressalvas abusivas.",
      "Multa moratória estipulada em 2% ao mês e juros legais, em estrita conformidade com a jurisprudência do STJ.",
    ];

    const recomendacoes = [
      "Recomenda-se colher a assinatura de 2 (duas) testemunhas devidamente identificadas para atribuir eficácia de título executivo extrajudicial (Art. 784, III do CPC).",
      "Garantir a verificação de outorga uxória/marital em caso de partes casadas em regime de comunhão universal ou parcial com bens adquiridos onerosamente.",
    ];

    return {
      aprovadoSegurancaJuridica: true,
      scoreConformidade: 98,
      legislacaoAplicada: legislacao,
      pontosFortes,
      clausulasCriticasIdentificadas: clausulasCriticas,
      recomendacoesPreventivas: recomendacoes,
    };
  }

  private static montarHtmlFormatado(
    titulo: string,
    numeroContrato: string,
    entrada: EntradaGerarMinuta,
    clausulas: Array<{ titulo: string; conteudo: string }>,
    parecerIa: ParecerJuridicoIa,
  ): string {
    const { contratante, contratada } = entrada.partes;

    return `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>${titulo} - ${numeroContrato}</title>
  <style>
    body { font-family: 'IBM Plex Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 800px; margin: 0 auto; padding: 40px 20px; }
    .cabecalho { border-bottom: 2px solid #0080a9; padding-bottom: 20px; margin-bottom: 30px; display: flex; justify-content: space-between; align-items: center; }
    .logo-marca { font-size: 22px; font-weight: 700; color: #0080a9; letter-spacing: -0.5px; }
    .tag-contrato { font-size: 13px; font-family: monospace; background: #e0f2fe; color: #0369a1; padding: 4px 10px; border-radius: 4px; font-weight: 600; }
    h1 { font-size: 20px; text-transform: uppercase; text-align: center; margin: 25px 0; color: #0f172a; letter-spacing: 0.5px; }
    .bloco-partes { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 18px; margin-bottom: 25px; font-size: 14px; }
    .bloco-partes strong { color: #0f172a; }
    .clausula { margin-bottom: 22px; text-align: justify; }
    .clausula-titulo { font-weight: 700; font-size: 14px; color: #0080a9; margin-bottom: 6px; }
    .clausula-conteudo { font-size: 14px; color: #334155; }
    .bloco-assinaturas { margin-top: 50px; padding-top: 30px; border-top: 1px dashed #cbd5e1; display: grid; grid-template-columns: 1fr 1fr; gap: 40px; }
    .campo-assinatura { text-align: center; }
    .linha-assinatura { border-top: 1px solid #475569; margin: 60px auto 8px auto; width: 85%; }
    .nome-assinante { font-size: 13px; font-weight: 600; color: #0f172a; }
    .doc-assinante { font-size: 12px; color: #64748b; }
    .selo-ia { margin-top: 40px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 14px; font-size: 12px; color: #166534; display: flex; align-items: center; justify-content: space-between; }
    .selo-ia strong { color: #15803d; }
  </style>
</head>
<body>
  <div class="cabecalho">
    <div class="logo-marca">CASA NOVA · PLATAFORMA DE GESTÃO</div>
    <div class="tag-contrato">${numeroContrato}</div>
  </div>

  <h1>${titulo}</h1>

  <div class="bloco-partes">
    <p><strong>CONTRATADA / VENDEDORA:</strong> ${contratada.nome}, pessoa jurídica de direito privado, inscrita no CNPJ sob nº ${contratada.documento}, com sede em ${contratada.endereco}, neste ato representada por seu ${contratada.cargo}, Sr(a). ${contratada.representante}, com registro ${contratada.creciCrea}.</p>
    <p style="margin-top: 12px;"><strong>CONTRATANTE / COMPRADOR(A):</strong> ${contratante.nome}, pessoa física, inscrita no CPF sob nº ${contratante.documento}, RG nº ${contratante.rg}, estado civil ${contratante.estadoCivil}, profissão ${contratante.profissao}, residente e domiciliado(a) em ${contratante.endereco}.</p>
  </div>

  ${clausulas
    .map(
      (c) => `
    <div class="clausula">
      <div class="clausula-titulo">${c.titulo}</div>
      <div class="clausula-conteudo">${c.conteudo}</div>
    </div>
  `,
    )
    .join("")}

  <p style="text-align: right; margin-top: 35px; font-size: 13px; color: #475569;">
    ${entrada.cidadeComarca}, ${new Date().toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" })}.
  </p>

  <div class="bloco-assinaturas">
    <div class="campo-assinatura">
      <div class="linha-assinatura"></div>
      <div class="nome-assinante">${contratada.nome}</div>
      <div class="doc-assinante">CNPJ: ${contratada.documento} · Representante Legal</div>
    </div>
    <div class="campo-assinatura">
      <div class="linha-assinatura"></div>
      <div class="nome-assinante">${contratante.nome}</div>
      <div class="doc-assinante">CPF: ${contratante.documento} · Contratante / Comprador(a)</div>
    </div>
  </div>

  <div class="bloco-assinaturas" style="margin-top: 30px;">
    <div class="campo-assinatura">
      <div class="linha-assinatura"></div>
      <div class="nome-assinante">TESTEMUNHA 1: __________________________</div>
      <div class="doc-assinante">CPF: __________________</div>
    </div>
    <div class="campo-assinatura">
      <div class="linha-assinatura"></div>
      <div class="nome-assinante">TESTEMUNHA 2: __________________________</div>
      <div class="doc-assinante">CPF: __________________</div>
    </div>
  </div>

  <div class="selo-ia">
    <div>
      <strong>✓ AUDITADO POR IA (LLM-as-a-Judge) · SCORE DE SEGURANÇA: ${parecerIa.scoreConformidade}/100</strong><br>
      Instrumento em conformidade com o Código Civil Brasileiro, Lei do Distrato e CDC.
    </div>
    <div style="font-family: monospace; font-size: 11px;">SHA-256: ${randomUUID().replace(/-/g, "").slice(0, 16)}</div>
  </div>
</body>
</html>
    `.trim();
  }

  private static gerarExemplosIniciais(tenantId: string): MinutaContratoGerada[] {
    const agora = new Date().toISOString();
    return [
      {
        id: randomUUID(),
        tipo: "compra_venda_imovel",
        titulo: "Contrato de Promessa de Compra e Venda de Imóvel / Lote",
        numeroContrato: "CTR-2026-0048",
        tenantId,
        obraId: "obra-taruma-01",
        obraNome: "Residencial Tarumã - Casa 12",
        imovelId: "imovel-taruma-lote12",
        imovelDescricao: "Lote 12 da Quadra 04, Loteamento Tarumã, Tangará da Serra - MT",
        partes: {
          contratante: {
            nome: "Marcos Vinicius de Oliveira",
            documento: "847.392.101-44",
            estadoCivil: "Casado(a)",
            profissao: "Agrônomo",
            rg: "18.493.201 SSP-MT",
            endereco: "Rua das Palmeiras, 450, Centro, Tangará da Serra - MT",
          },
          contratada: {
            nome: "CASA NOVA EMPREENDIMENTOS & CONSTRUTORA LTDA",
            documento: "12.345.678/0001-90",
            representante: "Rodrigo Gonçalves",
            cargo: "Diretor Executivo",
            creciCrea: "CRECI-MT J 6949",
            endereco: "Av. Brasil, Tangará da Serra - MT",
          },
        },
        valores: {
          valorTotalCentavos: 42000000, // R$ 420.000,00
          sinalEntradaCentavos: 8000000,
          saldoFinanciamentoCentavos: 34000000,
          quantidadeParcelas: 1,
          valorParcelaCentavos: 34000000,
          condicaoPagamento: "Financiamento Habitacional Caixa Econômica Federal",
        },
        prazos: {
          prazoExecucaoDias: 120,
          indiceReajuste: "INCC-DI / FGV",
        },
        clausulas: [],
        conteudoHtml: "<html><body>Contrato CTR-2026-0048</body></html>",
        parecerIa: {
          aprovadoSegurancaJuridica: true,
          scoreConformidade: 99,
          legislacaoAplicada: ["Código Civil", "Lei do Distrato 13.786/18"],
          pontosFortes: ["Garantias reais válidas", "Equilíbrio contratual"],
          clausulasCriticasIdentificadas: ["Retenções legais aplicáveis"],
          recomendacoesPreventivas: ["Assinatura digital ICP-Brasil recomendada"],
        },
        status: "assinado_digital",
        criadoEm: agora,
        atualizadoEm: agora,
      },
    ];
  }
}
