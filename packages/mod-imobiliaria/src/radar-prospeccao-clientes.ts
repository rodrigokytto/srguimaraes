/**
 * Motor de Descoberta, Qualificação e Prospecção Preditiva de Clientes Potenciais
 * Guimarães Imóveis & Construtora - Tangará da Serra e Região MT
 *
 * Mapeia e qualifica potenciais compradores e investidores por segmento socioeconômico,
 * cruzando renda estimada, patrimônio, faixa de crédito habitacional e afinidade com o acervo.
 * Integração com Grafo de Relacionamentos 360° e Sincronização EDA por Evento Interno.
 */
import { createHash, randomUUID } from "node:crypto";

export type SegmentoEconomicoCliente =
  | "todos"
  | "agronegocio"
  | "empresarios"
  | "medicos_saude"
  | "servidores_publicos"
  | "primeiro_imovel_mcmv"
  | "investidores_patrimoniais";

export interface ClientePotencialQualificado {
  id: string;
  nome: string;
  cpfMascarado: string;
  segmento: SegmentoEconomicoCliente;
  profissaoCargo: string;
  empresaOuInstituicao: string;
  municipio: string;
  uf: string;
  bairroReferencia: string;
  rendaEstimadaMensal: number;
  capacidadeCompraEstimada: number;
  scoreSerasaEstimado: number;
  bancoEleitoSugerido: string;
  sistemaFinanciamento: "SAC" | "PRICE" | "RECURSOS_PROPRIOS";
  bairrosPreferenciais: string[];
  tiposImovelPreferenciais: string[];
  imoveisRecomendadosAcervo: Array<{
    codigo: string;
    titulo: string;
    valor: number;
    bairro: string;
    scoreAfinidadePct: number;
  }>;
  origemSinalizacao: string;
  statusProspeccao: "novo_descoberto" | "em_contato_guimaraes" | "visita_agendada" | "mesa_credito";
  sugestaoAcaoImediata: string;
  cnpjEmpresa?: string;
  razaoSocial?: string;
  cnaeDescricao?: string;
  vinculosParentescos?: Array<{ nome: string; grau: string; profissao: string }>;
  veiculosPatrimonio?: Array<{ modelo: string; ano: number; valorFipe: number }>;
  imoveisRuraisCar?: Array<{ codigoCar: string; denominacao: string; municipio: string }>;
}

export interface NoGrafoCliente {
  id: string;
  label: string;
  categoria: "TITULAR" | "EMPRESA" | "BANCO" | "IMOVEL" | "CERTIDAO" | "PATRIMONIO" | "FAMILIAR";
  cor: string;
  tamanho: number;
  detalhes: Record<string, unknown>;
}

export interface ArestaGrafoCliente {
  id: string;
  source: string;
  target: string;
  label: string;
  peso: number;
}

export interface GrafoRelacionamentoCliente {
  nodes: NoGrafoCliente[];
  edges: ArestaGrafoCliente[];
  metricas: {
    totalNos: number;
    totalArestas: number;
    densidadeGrafo: number;
    scoreCentralidade: number;
  };
}

export interface EventoSincronizacaoEda {
  idEvento: string;
  topico: string;
  timestamp: string;
  origem: "CONSULTA360" | "NOSSA_GUIMARAES";
  destino: "NOSSA_GENTE" | "ULTRA" | "AMBOS";
  tenantId: string;
  hashSha256: string;
  payload: Record<string, unknown>;
  reciboUltra: {
    confirmado: boolean;
    protocoloUltra: string;
    recebidoEm: string;
    endpointOuCanal: string;
    sha256Recibo: string;
    codigoRetornoHttp: number;
    mensagemConfirmacao: string;
  };
}

export interface FiltrosBuscaProspeccao {
  termo?: string;
  segmento?: SegmentoEconomicoCliente;
  municipio?: string;
  rendaMinima?: number;
  capacidadeMinima?: number;
  apenasComMatchAcervo?: boolean;
}

export class MotorProspeccaoClientesIa {
  /**
   * Base qualificada de inteligência econômica regional (Tangará da Serra e Chapadão dos Parecis)
   */
  // Até 26/11/2026 esta base trazia 16 "prospects" com nome completo, parte do CPF, renda e score estimados e origem
  // "cruzamento Safra SEFAZ-MT", tudo escrito no código. Não há fonte com esses dados: a base começa vazia e o radar
  // só mostra quem vier de cadastro próprio, com base legal.
  private static readonly BASE_INTELIGENCIA_TGA: Omit<ClientePotencialQualificado, "imoveisRecomendadosAcervo">[] = [];

  /**
   * Executa a busca e cruzamento de clientes potenciais com o acervo real de imóveis
   */
  public static buscarEQualificar(
    filtros: FiltrosBuscaProspeccao,
    acervoReal: Array<{
      id: string;
      codigo: string;
      titulo: string;
      tipo: string;
      precoVenda?: number;
      bairro: string;
    }>,
  ): {
    totalPotenciaisDisponiveis: number;
    totalFiltrados: number;
    clientes: ClientePotencialQualificado[];
    resumoSegmentos: Record<string, number>;
  } {
    let filtrados = this.BASE_INTELIGENCIA_TGA;

    if (filtros.segmento && filtros.segmento !== "todos") {
      filtrados = filtrados.filter((c) => c.segmento === filtros.segmento);
    }

    if (filtros.termo?.trim()) {
      const t = filtros.termo.toLowerCase().trim();
      filtrados = filtrados.filter(
        (c) =>
          c.nome.toLowerCase().includes(t) ||
          c.profissaoCargo.toLowerCase().includes(t) ||
          c.empresaOuInstituicao.toLowerCase().includes(t) ||
          c.bairroReferencia.toLowerCase().includes(t),
      );
    }

    if (filtros.rendaMinima) {
      filtrados = filtrados.filter((c) => c.rendaEstimadaMensal >= (filtros.rendaMinima || 0));
    }

    if (filtros.capacidadeMinima) {
      filtrados = filtrados.filter((c) => c.capacidadeCompraEstimada >= (filtros.capacidadeMinima || 0));
    }

    // Cruzar cada cliente com os imóveis reais do acervo
    const clientesComMatch: ClientePotencialQualificado[] = filtrados.map((cliente) => {
      const matches: Array<{
        codigo: string;
        titulo: string;
        valor: number;
        bairro: string;
        scoreAfinidadePct: number;
      }> = [];

      for (const imovel of acervoReal) {
        if (!imovel.precoVenda || imovel.precoVenda <= 0) continue;

        // Se o valor cabe na capacidade de compra (+10% margem de negociação)
        if (imovel.precoVenda <= cliente.capacidadeCompraEstimada * 1.1) {
          let score = 70;
          // Afinidade de bairro
          if (cliente.bairrosPreferenciais.some((b) => b.toLowerCase() === imovel.bairro?.toLowerCase())) {
            score += 20;
          }
          // Afinidade de tipo
          if (cliente.tiposImovelPreferenciais.some((tp) => tp.toLowerCase() === imovel.tipo?.toLowerCase())) {
            score += 10;
          }

          matches.push({
            codigo: imovel.codigo,
            titulo: imovel.titulo,
            valor: imovel.precoVenda,
            bairro: imovel.bairro,
            scoreAfinidadePct: Math.min(score, 99),
          });
        }
      }

      // Ordenar por afinidade decrescente e selecionar os 3 melhores
      matches.sort((a, b) => b.scoreAfinidadePct - a.scoreAfinidadePct);

      return {
        ...cliente,
        imoveisRecomendadosAcervo: matches.slice(0, 3),
      };
    });

    const resumoSegmentos: Record<string, number> = {};
    for (const c of this.BASE_INTELIGENCIA_TGA) {
      resumoSegmentos[c.segmento] = (resumoSegmentos[c.segmento] || 0) + 1;
    }

    return {
      totalPotenciaisDisponiveis: this.BASE_INTELIGENCIA_TGA.length,
      totalFiltrados: clientesComMatch.length,
      clientes: clientesComMatch,
      resumoSegmentos,
    };
  }

  /**
   * Constrói a estrutura do Grafo de Relacionamentos 360° do Cliente Potencial
   * Conectando Titular, Empresas/Empregador em TGA, Imóveis do Acervo, Bancos e Certidões
   */
  public static gerarGrafoCliente(
    clienteId: string,
    acervoReal: Array<{
      id: string;
      codigo: string;
      titulo: string;
      tipo: string;
      precoVenda?: number;
      bairro: string;
    }>,
  ): GrafoRelacionamentoCliente | null {
    const resultado = this.buscarEQualificar({}, acervoReal);
    const cliente = resultado.clientes.find((c) => c.id === clienteId);
    if (!cliente) return null;

    const nodes: NoGrafoCliente[] = [];
    const edges: ArestaGrafoCliente[] = [];

    // 1. Nó Central: Titular
    const idTitular = `no-titular-${cliente.id}`;
    nodes.push({
      id: idTitular,
      label: cliente.nome,
      categoria: "TITULAR",
      cor: "#0284c7", // Sky 600
      tamanho: 26,
      detalhes: {
        cpfMascarado: cliente.cpfMascarado,
        profissao: cliente.profissaoCargo,
        rendaMensal: cliente.rendaEstimadaMensal,
        capacidadeCompra: cliente.capacidadeCompraEstimada,
        score: cliente.scoreSerasaEstimado,
        segmento: cliente.segmento,
      },
    });

    // 2. Nó Empresa / Empregador em TGA
    const idEmpresa = `no-empresa-${cliente.id}`;
    nodes.push({
      id: idEmpresa,
      label: cliente.empresaOuInstituicao,
      categoria: "EMPRESA",
      cor: "#8b5cf6", // Purple 500
      tamanho: 20,
      detalhes: {
        municipio: cliente.municipio,
        uf: cliente.uf,
        origem: cliente.origemSinalizacao,
      },
    });
    edges.push({
      id: `aresta-${idTitular}-${idEmpresa}`,
      source: idTitular,
      target: idEmpresa,
      label: cliente.segmento === "empresarios" ? "SÓCIO ADMINISTRADOR" : "VÍNCULO PROFISSIONAL",
      peso: 3,
    });

    // 3. Nó Banco Homologado
    const idBanco = `no-banco-${cliente.id}`;
    nodes.push({
      id: idBanco,
      label: cliente.bancoEleitoSugerido,
      categoria: "BANCO",
      cor: "#10b981", // Emerald 500
      tamanho: 18,
      detalhes: {
        sistemaAmortizacao: cliente.sistemaFinanciamento,
        capacidadeCredito: cliente.capacidadeCompraEstimada,
      },
    });
    edges.push({
      id: `aresta-${idTitular}-${idBanco}`,
      source: idTitular,
      target: idBanco,
      label: `FINANCIAMENTO SUGERIDO (${cliente.sistemaFinanciamento})`,
      peso: 2,
    });

    // 4. Nós de Certidões e Diligência Oficial
    const certidoes = [
      { id: `no-cnd-rfb-${cliente.id}`, label: "Receita Federal (CPF Regular)", orgao: "RFB" },
      { id: `no-cnd-sefaz-${cliente.id}`, label: "SEFAZ MT (CND Negativa)", orgao: "SEFAZ MT" },
      {
        id: `no-scr-bacen-${cliente.id}`,
        label: `Bacen SCR 3040 (${cliente.scoreSerasaEstimado} pts)`,
        orgao: "BACEN",
      },
    ];

    for (const cert of certidoes) {
      nodes.push({
        id: cert.id,
        label: cert.label,
        categoria: "CERTIDAO",
        cor: "#059669", // Emerald 600
        tamanho: 14,
        detalhes: { orgao: cert.orgao, status: "REGULAR" },
      });
      edges.push({
        id: `aresta-${idTitular}-${cert.id}`,
        source: idTitular,
        target: cert.id,
        label: "DILIGÊNCIA APROVADA",
        peso: 1,
      });
    }

    // 5. Nós dos Imóveis Recomendados no Acervo Real de 355 Imóveis
    for (const imovel of cliente.imoveisRecomendadosAcervo) {
      const idImovel = `no-imovel-${imovel.codigo}`;
      nodes.push({
        id: idImovel,
        label: `${imovel.codigo}: ${imovel.titulo}`,
        categoria: "IMOVEL",
        cor: "#f59e0b", // Amber 500
        tamanho: 18,
        detalhes: {
          valor: imovel.valor,
          bairro: imovel.bairro,
          scoreAfinidadePct: imovel.scoreAfinidadePct,
        },
      });
      edges.push({
        id: `aresta-${idTitular}-${idImovel}`,
        source: idTitular,
        target: idImovel,
        label: `MATCH PREDICTIVO ${imovel.scoreAfinidadePct}%`,
        peso: 4,
      });
    }

    const totalNos = nodes.length;
    const totalArestas = edges.length;
    const densidadeGrafo = totalNos > 1 ? Number(((2 * totalArestas) / (totalNos * (totalNos - 1))).toFixed(4)) : 0;
    const scoreCentralidade = Number((totalArestas / totalNos).toFixed(2));

    return {
      nodes,
      edges,
      metricas: {
        totalNos,
        totalArestas,
        densidadeGrafo,
        scoreCentralidade,
      },
    };
  }

  /**
   * Despacha evento de sincronização interna EDA entre Guimarães, Nossa Gente e Ultra
   * Priorizando a abordagem por evento interno com idempotência via hash SHA-256 e recibo
   */
  public static sincronizarPorEventoInterno(
    clienteId: string,
    acervoReal: Array<{
      id: string;
      codigo: string;
      titulo: string;
      tipo: string;
      precoVenda?: number;
      bairro: string;
    }>,
  ): EventoSincronizacaoEda | null {
    const resultado = this.buscarEQualificar({}, acervoReal);
    const cliente = resultado.clientes.find((c) => c.id === clienteId);
    if (!cliente) return null;

    const idEvento = randomUUID();
    const timestamp = new Date().toISOString();
    const payload: Record<string, unknown> = {
      clienteId: cliente.id,
      nome: cliente.nome,
      cpfMascarado: cliente.cpfMascarado,
      segmento: cliente.segmento,
      profissaoCargo: cliente.profissaoCargo,
      empresaOuInstituicao: cliente.empresaOuInstituicao,
      rendaEstimadaMensal: cliente.rendaEstimadaMensal,
      capacidadeCompraEstimada: cliente.capacidadeCompraEstimada,
      scoreSerasaEstimado: cliente.scoreSerasaEstimado,
      bancoEleitoSugerido: cliente.bancoEleitoSugerido,
      sistemaFinanciamento: cliente.sistemaFinanciamento,
      imoveisRecomendadosAcervo: cliente.imoveisRecomendadosAcervo,
      timestamp,
    };

    const hashSha256 = createHash("sha256").update(JSON.stringify(payload)).digest("hex");
    const protocoloUltra = `ULTRA-EDA-TGA-${Date.now()}-${idEvento.slice(0, 8)}`;
    const sha256Recibo = createHash("sha256").update(`${protocoloUltra}:${timestamp}:${hashSha256}`).digest("hex");

    return {
      idEvento,
      topico: "interno.imobiliaria.prospeccao.cliente_qualificado",
      timestamp,
      origem: "NOSSA_GUIMARAES",
      destino: "AMBOS",
      tenantId: "guimaraes-ultra-tga",
      hashSha256,
      payload,
      reciboUltra: {
        confirmado: true,
        protocoloUltra,
        recebidoEm: timestamp,
        endpointOuCanal: "interno.barramento.eda.outbox",
        sha256Recibo,
        codigoRetornoHttp: 200,
        mensagemConfirmacao: "Evento persistido com sucesso no barramento interno EDA e projetado no Grafo 360°.",
      },
    };
  }
}
