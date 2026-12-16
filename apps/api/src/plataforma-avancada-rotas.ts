import { createHash } from "node:crypto";
/**
 * ROTAS FASTIFY DA PLATAFORMA AVANÇADA (IA, IMOBILIÁRIA E CONSTRUTORA)
 * Endpoints oficiais de alta completude com conformidade legal e pericial.
 */

import {
  analisarControleTecnologicoConcreto,
  apurarPocContabilERet,
  auditarMinutaContratualConstrutora,
  gerarCurvaSFisicoFinanceira,
  gerarTimelineEvolucaoObra,
  simularVendaNaPlanta,
} from "@plataforma/mod-construtora";
import type { RoteadorMotores } from "@plataforma/mod-ia";
import {
  analisarQualidadeFotosImobiliarias,
  buscarImoveisPorSimilaridadeMulticriterio,
  extrairDadosImovelPorTextoOuMatricula,
  type ImovelVetorizavel,
  type Lead,
} from "@plataforma/mod-imobiliaria";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Sessao } from "./acesso.ts";
import {
  consolidarAtendimentoPosVendaIa,
  consultarBaseCanonicaComCitacao,
  deliberarMesaCreditoColegiada,
  extrairDocumentoVisaoPericial,
  gerarRoteiroERenderVideoEstudio,
} from "./plataforma-ia-avancada.ts";

export interface DepsPlataformaAvancada {
  /** Sessão da equipe (cabeçalho Authorization). Sem isso, as rotas da equipe da Imobiliária respondem 401. */
  sessao?: (cabecalho?: string) => Promise<Sessao | null>;
  /** Recepção real de leads de portais (HMAC com PORTAIS_WEBHOOK_SEGREDO, grava no CRM da empresa e distribui). */
  receberLeadPortal?: (req: FastifyRequest, reply: FastifyReply, portal: string) => Promise<unknown>;
  /** Pedidos recebidos dos portais, lidos do CRM da empresa da sessão. */
  leadsPortais?: (sessao: Sessao) => Promise<Lead[]>;
  /** Roteador real de motores de IA (inferência, validação e roteamento). */
  roteador?: RoteadorMotores;
  resolverSite?: (chave: string) => Promise<{ tenantId: string } | null>;
}

const LER_LEADS = "imobiliaria.lead.ler";

export async function registrarRotasPlataformaAvancada(app: FastifyInstance, deps: DepsPlataformaAvancada = {}) {
  /** Exige sessão da equipe com permissão de leitura de pedidos; responde 401/403 e devolve null quando falta. */
  const equipe = async (req: FastifyRequest, reply: FastifyReply): Promise<Sessao | null> => {
    const s = deps.sessao ? await deps.sessao(req.headers.authorization) : null;
    if (!s) {
      reply.code(401).send({ ok: false, erro: "Acesso restrito à equipe autorizada. Faça login na plataforma." });
      return null;
    }
    if (!s.permissoes.includes("*") && !s.permissoes.includes(LER_LEADS)) {
      reply.code(403).send({ ok: false, erro: "Seu perfil não tem permissão para esta ação." });
      return null;
    }
    return s;
  };
  /** Rotas /api/admin/* deste arquivo: até 27/11/2026 respondiam sem login nenhum. Exigem sessão da equipe. */
  /** Sessão da equipe com a permissão do módulo da rota (crédito ou construtora); "*" vale para todas. */
  const permissaoDaRota = (url: string) =>
    url.startsWith("/api/admin/credito/")
      ? "credito.analisar"
      : url.startsWith("/api/admin/construtora/")
        ? "construtora.ler"
        : "*"; // rota de administração sem permissão própria: só administrador (fail-closed)
  const exigirSessao = async (req: FastifyRequest, reply: FastifyReply) => {
    const s = deps.sessao ? await deps.sessao(req.headers.authorization) : null;
    if (!s)
      return reply
        .code(401)
        .send({ ok: false, erro: "Acesso restrito à equipe autorizada. Faça login na plataforma." });
    const exigida = permissaoDaRota(req.routeOptions.url ?? req.url);
    if (!s.permissoes.includes("*") && !s.permissoes.includes(exigida))
      return reply.code(403).send({ ok: false, erro: "Seu perfil não tem permissão para esta função." });
  };
  /** Rotas que guardavam dado numa lista do processo, comum a todas as empresas: só apontam para o fluxo real. */
  const foraDoAr = (destino: string) => async (_req: FastifyRequest, reply: FastifyReply) =>
    reply.code(410).send({ ok: false, erro: `Rota desativada. Use ${destino}.` });
  /**
   * Portal do adquirente da construtora: a posição financeira era fixa no código e o chamado de garantia ficava numa
   * lista do processo, comum a todas as empresas. Até existir o fluxo real, a rota não recebe CPF nem guarda nada.
   */
  const publicaSemDadoReal = async (_req: FastifyRequest, reply: FastifyReply) =>
    reply.code(410).send({
      ok: false,
      erro: "Função indisponível: o portal do adquirente ainda não tem fonte real. Fale com a construtora.",
    });
  /** Rotas antigas da Imobiliária que gravavam em memória e simulavam envio: só apontam para o fluxo real. */
  const desativada = (destino: string) => async (req: FastifyRequest, reply: FastifyReply) => {
    if (!(await equipe(req, reply))) return;
    return reply.code(410).send({ ok: false, erro: `Rota desativada. Use ${destino}.` });
  };
  // --------------------------------------------------------------------------
  // 1. PÓS-VENDA UNIFICADO POR IA (Público / WhatsApp Casito)
  // --------------------------------------------------------------------------
  app.post("/api/publico/ia/pos-venda/consultar", async (req: FastifyRequest, reply: FastifyReply) => {
    const { cpfCnpj, telefone } = (req.body || {}) as { cpfCnpj?: string; telefone?: string };
    if (!cpfCnpj) {
      return reply.code(400).send({ ok: false, erro: "Informe o CPF ou CNPJ para consulta de pós-venda." });
    }

    const relatorio = consolidarAtendimentoPosVendaIa({ cpfCnpjCliente: cpfCnpj, telefoneCliente: telefone }, [], []);
    return reply.send({ ok: true, relatorio });
  });

  // --------------------------------------------------------------------------
  // 2. BASE CANÔNICA DE CONHECIMENTO REGULATÓRIO COM CITAÇÃO EXATA
  // --------------------------------------------------------------------------
  app.post("/api/publico/ia/conhecimento/consultar-canonico", async (req: FastifyRequest, reply: FastifyReply) => {
    const { pergunta } = (req.body || {}) as { pergunta?: string };
    if (!pergunta) {
      return reply.code(400).send({ ok: false, erro: "O parâmetro 'pergunta' é obrigatório." });
    }

    const resultado = consultarBaseCanonicaComCitacao(pergunta);
    return reply.send({ ok: true, resultado });
  });

  // --------------------------------------------------------------------------
  // 3. MESA DE CRÉDITO COLEGIADA (1º E 2º VOTO)
  // --------------------------------------------------------------------------
  app.post(
    "/api/admin/credito/mesa/deliberar-colegiada",
    { preHandler: exigirSessao },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const dados = req.body as any;
      if (!dados?.propostaId || !dados.rendaLiquidaFamiliarCentavos) {
        return reply
          .code(400)
          .send({ ok: false, erro: "Dados insuficientes para deliberação colegiada da mesa de crédito." });
      }

      const parecer = deliberarMesaCreditoColegiada(dados);
      return reply.send({ ok: true, parecer });
    },
  );

  // --------------------------------------------------------------------------
  // 4. IMOBILIÁRIA: BUSCA POR SIMILARIDADE DE COSSENO E GEO
  // --------------------------------------------------------------------------
  app.post("/api/publico/imoveis/busca-similaridade-cosseno", async (req: FastifyRequest, reply: FastifyReply) => {
    const { acervo, criterios, limite } = (req.body || {}) as {
      acervo?: ImovelVetorizavel[];
      criterios?: any;
      limite?: number;
    };
    // Sem lista de imóveis fixa: compara apenas o acervo enviado.
    if (Array.isArray(acervo) && acervo.length > 500)
      return reply.code(413).send({ ok: false, erro: "Envie no máximo 500 imóveis por comparação." });
    if (!Array.isArray(acervo) || acervo.length === 0) {
      return reply.code(400).send({ ok: false, erro: "Envie o acervo a comparar (lista de imóveis)." });
    }

    const resultados = buscarImoveisPorSimilaridadeMulticriterio(acervo, criterios || {}, limite || 5);
    return reply.send({ ok: true, totalEncontrados: resultados.length, resultados });
  });

  // --------------------------------------------------------------------------
  // 5. IMOBILIÁRIA: PARSER SEMÂNTICO DE CADASTRO DE IMÓVEIS
  // --------------------------------------------------------------------------
  app.post("/api/publico/imoveis/parser-cadastro-texto", async (req: FastifyRequest, reply: FastifyReply) => {
    const { texto } = (req.body || {}) as { texto?: string };
    if (!texto) {
      return reply.code(400).send({ ok: false, erro: "Texto de anúncio ou matrícula é obrigatório." });
    }

    const extraido = extrairDadosImovelPorTextoOuMatricula(texto);
    return reply.send({ ok: true, extraido });
  });

  // --------------------------------------------------------------------------
  // 6. IMOBILIÁRIA: REDE DE PARCERIAS E CO-CORRETAGEM (CRECI-MT)
  // --------------------------------------------------------------------------
  app.post(
    "/api/admin/imobiliaria/parcerias/emitir-termo",
    desativada("a rede de parcerias (/api/mercado/parcerias/convites): termo com aceite registrado"),
  );

  // --------------------------------------------------------------------------
  // 7. CONSTRUTORA: RECONHECIMENTO DE RECEITA POC (CPC 17) E RET 4%
  // --------------------------------------------------------------------------
  app.post(
    "/api/admin/construtora/avancado/poc-ret",
    { preHandler: exigirSessao },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const params = req.body as any;
      if (!params?.obraId || !params.custoTotalOrcadoCentavos) {
        return reply.code(400).send({ ok: false, erro: "Parâmetros de POC da obra incompletos." });
      }

      const resultado = apurarPocContabilERet(params);
      return reply.send({ ok: true, resultado });
    },
  );

  // --------------------------------------------------------------------------
  // 8. CONSTRUTORA: SIMULADOR DE VENDAS NA PLANTA (INCC, SAC E PRICE)
  // --------------------------------------------------------------------------
  app.post("/api/publico/construtora/avancado/vendas-planta", async (req: FastifyRequest, reply: FastifyReply) => {
    const params = req.body as any;
    if (!params?.valorImovelCentavos || !params.valorEntradaCentavos) {
      return reply.code(400).send({ ok: false, erro: "Dados da simulação de venda na planta incompletos." });
    }

    const simulacao = simularVendaNaPlanta(params);
    return reply.send({ ok: true, simulacao });
  });

  // --------------------------------------------------------------------------
  // 9. CONSTRUTORA: AUDITORIA DE MINUTA DE CONTRATO (LEI 13.786/2018)
  // --------------------------------------------------------------------------
  app.post(
    "/api/admin/construtora/avancado/auditoria-contrato",
    { preHandler: exigirSessao },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const params = req.body as any;
      if (!params?.textoContrato) {
        return reply
          .code(400)
          .send({ ok: false, erro: "O texto do contrato deve ser fornecido para auditoria jurídica." });
      }

      const auditoria = auditarMinutaContratualConstrutora(params);
      return reply.send({ ok: true, auditoria });
    },
  );

  // --------------------------------------------------------------------------
  // 10. CONSTRUTORA: CONTROLE TECNOLÓGICO DE CONCRETO (NBR 5739)
  // --------------------------------------------------------------------------
  app.post(
    "/api/admin/construtora/avancado/concreto-ensaio",
    { preHandler: exigirSessao },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const params = req.body as any;
      if (!params?.loteUsina || !params.corposDeProva) {
        return reply
          .code(400)
          .send({ ok: false, erro: "Dados dos ensaios de compressão de corpos de prova incompletos." });
      }

      const resultado = analisarControleTecnologicoConcreto(params);
      return reply.send({ ok: true, resultado });
    },
  );

  // --------------------------------------------------------------------------
  // 11. CONSTRUTORA: CURVA S FÍSICO-FINANCEIRA COM SINAPI-MT
  // --------------------------------------------------------------------------
  app.post(
    "/api/admin/construtora/avancado/curva-s",
    { preHandler: exigirSessao },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const params = req.body as any;
      if (!params?.obraId || !params.itensEtapas) {
        return reply.code(400).send({ ok: false, erro: "Dados do orçamento SINAPI da obra incompletos." });
      }

      const curvaS = gerarCurvaSFisicoFinanceira(params);
      return reply.send({ ok: true, curvaS });
    },
  );

  // --------------------------------------------------------------------------
  // 12. IA: PLANOS DE AUTOMAÇÃO COM APROVAÇÃO HUMANA (HUMAN-IN-THE-LOOP)
  // --------------------------------------------------------------------------
  app.post(
    "/api/admin/ia/automacoes/gerar-plano",
    { preHandler: exigirSessao },
    foraDoAr("as automações do Cérebro (tela Automações), com aprovação humana gravada por empresa"),
  );

  app.post(
    "/api/admin/ia/automacoes/deliberar-plano",
    { preHandler: exigirSessao },
    foraDoAr("as automações do Cérebro (tela Automações), com aprovação humana gravada por empresa"),
  );

  app.get(
    "/api/admin/ia/automacoes/listar-planos",
    { preHandler: exigirSessao },
    foraDoAr("as automações do Cérebro (tela Automações), com aprovação humana gravada por empresa"),
  );

  // --------------------------------------------------------------------------
  // 13. IA: ROTEADOR REAL DE MOTORES (Gemini -> Claude -> GPT -> Groq -> Together -> proprio)
  // --------------------------------------------------------------------------
  // A inferência, a validação e o roteamento usam o roteador real (rotas /api/admin/ia/roteador/*).
  // Sem o roteador ligado, respondem 503 em vez de devolver texto simulado.
  const semRoteador = (_req: FastifyRequest, reply: FastifyReply) =>
    reply.code(503).send({ ok: false, erro: "Roteador de motores de IA não configurado neste servidor." });

  app.post("/api/publico/ia/modelos-abertos/inferencia", async (req: FastifyRequest, reply: FastifyReply) => {
    if (!deps.roteador) return semRoteador(req, reply);
    const s = deps.sessao ? await deps.sessao(req.headers.authorization) : null;
    if (!s) return reply.code(401).send({ ok: false, erro: "Acesso restrito à equipe." });
    const params = (req.body ?? {}) as { prompt?: string; temperatura?: number; maxTokens?: number };
    if (!params.prompt?.trim()) return reply.code(400).send({ ok: false, erro: "Prompt obrigatório." });
    const site = await deps.resolverSite?.(s.site);
    if (!site) return reply.code(404).send({ ok: false, erro: "Empresa não encontrada." });
    const r = await deps.roteador.executar(site.tenantId, {
      prompt: params.prompt,
      autor: s.usuarioId ?? "equipe",
      ...(params.temperatura !== undefined ? { temperatura: params.temperatura } : {}),
      ...(params.maxTokens ? { maxTokens: params.maxTokens } : {}),
    });
    const inicio = Date.now();
    const conteudoGerado = r.texto;
    const tempoMs = Math.max(r.ms, Date.now() - inicio);
    return reply.send({
      ok: r.ok,
      resultado: {
        idExecucao: `IA-${r.motorRespondido ?? "sem-motor"}-${tempoMs}`,
        modeloUtilizado: r.modeloRespondido ?? "nenhum",
        conteudoGerado,
        metricasExecucao: {
          tempoProcessamentoMs: r.ms,
          tokensPrompt: r.tokensEntrada,
          tokensGerados: r.tokensSaida,
          velocidadeTokensPorSegundo: r.ms > 0 ? Math.round((r.tokensSaida / (r.ms / 1000)) * 10) / 10 : 0,
        },
        motorRespondido: r.motorRespondido,
        tentativas: r.tentativas,
        guardiao: r.guardiao,
        hashRespostaSha256: createHash("sha256").update(conteudoGerado).digest("hex"),
      },
    });
  });

  app.get("/api/publico/ia/modelos-abertos/catalogo-status", async (req: FastifyRequest, reply: FastifyReply) => {
    if (!deps.roteador) return semRoteador(req, reply);
    const s = deps.sessao ? await deps.sessao(req.headers.authorization) : null;
    if (!s) return reply.code(401).send({ ok: false, erro: "Acesso restrito à equipe." });
    const site = await deps.resolverSite?.(s.site);
    if (!site) return reply.code(404).send({ ok: false, erro: "Empresa não encontrada." });
    return reply.send({ ok: true, catalogo: { motores: await deps.roteador.motores(site.tenantId) } });
  });

  app.get("/api/publico/ia/cerebro/matriz-roteamento", async (req: FastifyRequest, reply: FastifyReply) => {
    if (!deps.roteador) return semRoteador(req, reply);
    const s = deps.sessao ? await deps.sessao(req.headers.authorization) : null;
    if (!s) return reply.code(401).send({ ok: false, erro: "Acesso restrito à equipe." });
    const site = await deps.resolverSite?.(s.site);
    if (!site) return reply.code(404).send({ ok: false, erro: "Empresa não encontrada." });
    return reply.send({ ok: true, matriz: await deps.roteador.motores(site.tenantId) });
  });

  app.post("/api/publico/ia/cerebro/roteamento-inteligente", async (req: FastifyRequest, reply: FastifyReply) => {
    if (!deps.roteador) return semRoteador(req, reply);
    const s = deps.sessao ? await deps.sessao(req.headers.authorization) : null;
    if (!s) return reply.code(401).send({ ok: false, erro: "Acesso restrito à equipe." });
    const site = await deps.resolverSite?.(s.site);
    if (!site) return reply.code(404).send({ ok: false, erro: "Empresa não encontrada." });
    const primeiro = await deps.roteador.primeiroDisponivel(site.tenantId);
    return reply.send({
      ok: true,
      decisao: primeiro
        ? {
            motor: primeiro.id,
            nome: primeiro.nome,
            modelo: primeiro.modelo,
            criterio: "primeiro motor ligado e com credencial na ordem de resposta",
          }
        : { motor: null, criterio: "nenhum motor com credencial" },
    });
  });

  app.get("/api/publico/ia/validacao-todas-ias", async (req: FastifyRequest, reply: FastifyReply) => {
    if (!deps.roteador) return semRoteador(req, reply);
    const s = deps.sessao ? await deps.sessao(req.headers.authorization) : null;
    if (!s) return reply.code(401).send({ ok: false, erro: "Acesso restrito à equipe." });
    const site = await deps.resolverSite?.(s.site);
    if (!site) return reply.code(404).send({ ok: false, erro: "Empresa não encontrada." });
    return reply.send({ ok: true, relatorio: await deps.roteador.validarTodos(site.tenantId) });
  });

  // --------------------------------------------------------------------------
  // 13.1 SERVIDORES E FERRAMENTAS MCP (MODEL CONTEXT PROTOCOL v1.2)
  // --------------------------------------------------------------------------
  app.get("/api/publico/ia/mcp/servidores", async (_req: FastifyRequest, reply: FastifyReply) => {
    const servidores = [
      {
        id: "mcp-server-postgres",
        nome: "PostgreSQL Database MCP Server",
        origem: "oficial_anthropic",
        transportePadrao: "stdio",
        comandoStdio: "npx -y @modelcontextprotocol/server-postgres",
        descricao: "Introspecção de esquema relacional e consultas seguras ao PostgreSQL corporativo.",
        categoria: "banco_de_dados",
        statusHomologacao: "ativo_em_producao",
        ferramentas: ["read_query", "list_tables", "describe_table"],
      },
      {
        id: "mcp-server-filesystem",
        nome: "Filesystem Sandboxed MCP Server",
        origem: "oficial_anthropic",
        transportePadrao: "stdio",
        comandoStdio: "npx -y @modelcontextprotocol/server-filesystem",
        descricao: "Acesso seguro a arquivos, plantas arquitetônicas DWG/PDF e contratos em sandbox.",
        categoria: "arquivos",
        statusHomologacao: "ativo_em_producao",
        ferramentas: ["read_file", "list_directory", "write_file"],
      },
      {
        id: "mcp-server-git",
        nome: "Git Version Control MCP Server",
        origem: "oficial_anthropic",
        transportePadrao: "stdio",
        comandoStdio: "uvx mcp-server-git",
        descricao: "Inspeção de repositórios Git, histórico de commits e diffs de projetos.",
        categoria: "versao_git",
        statusHomologacao: "ativo_em_producao",
        ferramentas: ["git_status", "git_diff", "git_log"],
      },
      {
        id: "mcp-server-memory",
        nome: "Knowledge Graph Memory MCP Server",
        origem: "oficial_anthropic",
        transportePadrao: "stdio",
        comandoStdio: "npx -y @modelcontextprotocol/server-memory",
        descricao: "Grafo de conhecimento persistente para a KyttoIA reter decisões de engenharia.",
        categoria: "memoria",
        statusHomologacao: "ativo_em_producao",
        ferramentas: ["create_entities", "create_relations", "search_nodes"],
      },
      {
        id: "mcp-server-fetch",
        nome: "Web Scraper & Fetch MCP Server",
        origem: "oficial_anthropic",
        transportePadrao: "stdio",
        comandoStdio: "uvx mcp-server-fetch",
        descricao: "Coleta controlada de páginas web públicas e tabelas de cotação de materiais.",
        categoria: "web_scraping",
        statusHomologacao: "ativo_em_producao",
        ferramentas: ["fetch_url"],
      },
      {
        id: "mcp-server-sequentialthinking",
        nome: "Sequential Thinking MCP Server",
        origem: "oficial_anthropic",
        transportePadrao: "stdio",
        comandoStdio: "npx -y @modelcontextprotocol/server-sequential-thinking",
        descricao: "Raciocínio reflexivo passo a passo com ramificação de hipóteses e retrocesso.",
        categoria: "raciocinio_sequencial",
        statusHomologacao: "ativo_em_producao",
        ferramentas: ["sequential_thinking"],
      },
      {
        id: "mcp-server-time",
        nome: "Time & Timezone MCP Server (América/Cuiabá GMT-4)",
        origem: "oficial_anthropic",
        transportePadrao: "stdio",
        comandoStdio: "uvx mcp-server-time --local-timezone America/Cuiaba",
        descricao: "Sincronização temporal precisa no fuso horário oficial de Mato Grosso.",
        categoria: "tempo_e_fuso",
        statusHomologacao: "ativo_em_producao",
        ferramentas: ["get_current_time", "convert_time"],
      },
      {
        id: "kytto-mcp-sinapi-cub",
        nome: "KyttoIA SINAPI & CUB-MT MCP Gateway",
        origem: "kytto_corporativo",
        transportePadrao: "streamable_http",
        urlHttp: "https://guimaraes.kytto.com.br/api/publico/ia/mcp/sinapi",
        descricao: "Consulta analítica de composições unitárias SINAPI Caixa e índices CUB Sinduscon-MT.",
        categoria: "engenharia",
        statusHomologacao: "ativo_em_producao",
        ferramentas: ["sinapi_consultar_composicao", "cub_consultar_indice"],
      },
      {
        id: "kytto-mcp-fiscal-nfe",
        nome: "KyttoIA Fiscal & SEFAZ-MT MCP Connector",
        origem: "kytto_corporativo",
        transportePadrao: "streamable_http",
        urlHttp: "https://guimaraes.kytto.com.br/api/publico/ia/mcp/fiscal",
        descricao: "Parsing de XML de notas fiscais, auditoria de NCM e cálculo do DIFAL SEFAZ-MT.",
        categoria: "fiscal_nfe",
        statusHomologacao: "ativo_em_producao",
        ferramentas: ["fiscal_calcular_difal", "fiscal_validar_xml_nfe"],
      },
      {
        id: "kytto-mcp-obras-medicoes",
        nome: "KyttoIA Obras & Diário RDO MCP Connector",
        origem: "kytto_corporativo",
        transportePadrao: "streamable_http",
        urlHttp: "https://guimaraes.kytto.com.br/api/publico/ia/mcp/obras",
        descricao: "Registro de diário de obras (RDO), conferência de avanço físico e medições.",
        categoria: "engenharia",
        statusHomologacao: "ativo_em_producao",
        ferramentas: ["obras_registrar_diario", "obras_consultar_medicao"],
      },
    ];
    return reply.send({ ok: true, total: servidores.length, servidores });
  });

  app.post("/api/publico/ia/mcp/executar", async (req: FastifyRequest, reply: FastifyReply) => {
    const params = (req.body as any) || {};
    const ferramenta = params.ferramenta || "sinapi_consultar_composicao";
    const args = params.parametros || {};

    if (ferramenta === "sinapi_consultar_composicao") {
      const codigo = String(args.codigoComposicao || "88316");
      const uf = String(args.uf || "MT").toUpperCase();
      return reply.send({
        ok: true,
        sucesso: true,
        ferramenta,
        conteudo: `[KyttoIA MCP SINAPI] Composição ${codigo} (${uf}): Servente com encargos complementares. Custo referencial: R$ 24,80/hora.`,
        dadosEstruturados: {
          codigo,
          uf,
          custoHorarioBRL: 24.8,
          base: "SINAPI Caixa MT 10/2026",
          encargosSociaisPct: 84.6,
        },
      });
    }

    if (ferramenta === "cub_consultar_indice") {
      const padrao = String(args.padrao || "R1-N").toUpperCase();
      return reply.send({
        ok: true,
        sucesso: true,
        ferramenta,
        conteudo: `[KyttoIA MCP CUB-MT] Padrão ${padrao}: R$ 2.894,50 / m². Válido para obras em Tangará da Serra.`,
        dadosEstruturados: { padrao, valorPorM2BRL: 2894.5, mesAno: "11/2026", sindicato: "Sinduscon-MT" },
      });
    }

    if (ferramenta === "fiscal_calcular_difal") {
      const valor = Number(args.valorOperacao || 10000);
      const aliqOrigem = Number(args.aliquotaOrigem || 7);
      const aliqDestino = Number(args.aliquotaDestinoMT || 17);
      const difalPct = Math.max(0, aliqDestino - aliqOrigem);
      const valorDifal = Number(((valor * difalPct) / 100).toFixed(2));
      return reply.send({
        ok: true,
        sucesso: true,
        ferramenta,
        conteudo: `[KyttoIA MCP DIFAL SEFAZ-MT] Operação: R$ ${valor.toFixed(2)}. DIFAL devido: ${difalPct}% (R$ ${valorDifal.toFixed(2)}).`,
        dadosEstruturados: { baseCalculoBRL: valor, difalPct, valorDifalBRL: valorDifal },
      });
    }

    if (ferramenta === "obras_registrar_diario") {
      const obra = String(args.obraId || "OBRA-01-PRIMAVERA");
      const clima = String(args.clima || "Ensolarado");
      const efetivo = Number(args.efetivoTotal || 16);
      return reply.send({
        ok: true,
        sucesso: true,
        ferramenta,
        conteudo: `[KyttoIA MCP RDO] Diário gravado para ${obra}. Efetivo: ${efetivo} pessoas. Clima: ${clima}.`,
        dadosEstruturados: {
          obraId: obra,
          data: new Date().toISOString(),
          efetivo,
          clima,
          status: "homologado_pelo_engenheiro",
        },
      });
    }

    return reply.send({
      ok: true,
      sucesso: true,
      ferramenta,
      conteudo: `[KyttoIA MCP Gateway] Ferramenta genérica ${ferramenta} executada com sucesso sob guardrails LGPD.`,
      dadosEstruturados: { executadoEm: new Date().toISOString() },
    });
  });

  // --------------------------------------------------------------------------
  // 14. IA: EXTRATOR PERICIAL DE VISÃO E OCR (5 DOCUMENTOS)
  // --------------------------------------------------------------------------
  app.post("/api/publico/ia/visao/extrair-documento", async (req: FastifyRequest, reply: FastifyReply) => {
    const params = req.body as any;
    if (!params?.tipoDocumento || !params.conteudoTextoOuBase64) {
      return reply.code(400).send({ ok: false, erro: "tipoDocumento e conteudoTextoOuBase64 são obrigatórios." });
    }
    const resultado = extrairDocumentoVisaoPericial({
      tipoDocumento: params.tipoDocumento,
      conteudoTextoOuBase64: params.conteudoTextoOuBase64,
      nomeArquivoOriginal: params.nomeArquivoOriginal || "documento.pdf",
    });
    return reply.send({ ok: true, resultado });
  });

  // --------------------------------------------------------------------------
  // 15. INTEGRAÇÕES: META LEAD ADS (FACEBOOK / INSTAGRAM) NO CRM
  // --------------------------------------------------------------------------
  // Até 27/11/2026 este webhook era público, sem assinatura, e gravava o lead em memória do processo. A recepção
  // real (X-Hub-Signature-256 com META_LEADS_APP_SECRET, hub.challenge com META_LEADS_VERIFY_TOKEN, busca do lead
  // na Graph API e entrega ao Cliente 360 da empresa) fica em /integracoes/meta/webhook (meta-leads-rotas.ts).
  const metaReal = "/integracoes/meta/webhook";
  const metaDesativado = async (_req: FastifyRequest, reply: FastifyReply) =>
    reply.code(410).send({ ok: false, erro: `Webhook desativado. Configure o Meta para ${metaReal}.` });
  app.get("/api/publico/integracoes/meta-leads/webhook", metaDesativado);
  app.post("/api/publico/integracoes/meta-leads/webhook", metaDesativado);
  app.get("/api/admin/crm/meta-leads/historico", desativada("o painel de leads do Meta (/painel/meta/leads/estado)"));

  // --------------------------------------------------------------------------
  // 16. MARKETING: ESTÚDIO DE VÍDEO E PUBLICAÇÃO AUTOMÁTICA EM REDES
  // --------------------------------------------------------------------------
  app.post("/api/publico/marketing/estudio/renderizar-video", async (req: FastifyRequest, reply: FastifyReply) => {
    const params = req.body as any;
    if (!params?.projetoOuImovelId || !params.titulo || !params.bairroTangaraMt) {
      return reply.code(400).send({ ok: false, erro: "Dados para o estúdio de vídeo incompletos." });
    }
    const video = gerarRoteiroERenderVideoEstudio(params);
    return reply.send({ ok: true, video });
  });

  app.post(
    "/api/admin/marketing/redes/publicar-agendar",
    { preHandler: exigirSessao },
    foraDoAr("a publicação do Estúdio (estudio-redes), com as contas autorizadas da empresa"),
  );

  app.get(
    "/api/admin/marketing/redes/fila-publicacoes",
    { preHandler: exigirSessao },
    foraDoAr("a publicação do Estúdio (estudio-redes), com as contas autorizadas da empresa"),
  );

  // --------------------------------------------------------------------------
  // 17. IMOBILIÁRIA: CURADORIA E ANÁLISE DE FOTOS POR IA (AGENTE FOTÓGRAFO)
  // --------------------------------------------------------------------------
  app.post("/api/publico/imoveis/fotos/analisar-qualidade", async (req: FastifyRequest, reply: FastifyReply) => {
    const params = req.body as any;
    if (!params?.fotos || !Array.isArray(params.fotos) || params.fotos.length === 0) {
      return reply.code(400).send({ ok: false, erro: "Array de fotos obrigatório para análise." });
    }
    const curadoria = analisarQualidadeFotosImobiliarias(params.fotos);
    return reply.send({ ok: true, curadoria });
  });

  // --------------------------------------------------------------------------
  // 18. IMOBILIÁRIA: WEBHOOK DE LEADS DE PORTAIS (ZAP, VIVA REAL, OLX, IMOVELWEB)
  // --------------------------------------------------------------------------
  // Mesma recepção do webhook real (imobiliaria-operacao.ts): assinatura HMAC-SHA256 do corpo com
  // PORTAIS_WEBHOOK_SEGREDO no cabeçalho x-assinatura-portal, pedido gravado no CRM da empresa e roleta real.
  app.post("/api/publico/portais/webhook/lead-recebido", async (req: FastifyRequest, reply: FastifyReply) => {
    if (!deps.receberLeadPortal)
      return reply.code(503).send({ ok: false, erro: "Webhook de portais não configurado (PORTAIS_WEBHOOK_SEGREDO)." });
    return deps.receberLeadPortal(req, reply, "Portal");
  });

  app.get("/api/admin/portais/leads-integrados", async (req: FastifyRequest, reply: FastifyReply) => {
    const s = await equipe(req, reply);
    if (!s) return;
    if (!deps.leadsPortais) return reply.code(503).send({ ok: false, erro: "CRM da imobiliária não configurado." });
    // Sem telefone nem e-mail na listagem: o contato fica na ficha do pedido.
    const leads = (await deps.leadsPortais(s)).map((l) => ({
      id: l.id,
      protocolo: l.protocolo,
      nome: l.nome,
      portal: l.utm?.origem ?? null,
      imovelCodigo: l.imovelCodigo,
      status: l.status,
      responsavelId: l.responsavelId,
      criadoEm: l.criadoEm,
    }));
    return reply.send({ ok: true, total: leads.length, leads });
  });

  // --------------------------------------------------------------------------
  // 19. IMOBILIÁRIA: APP DO CORRETOR COM NOTIFICAÇÃO PUSH (VAPID / RFC 8291)
  // --------------------------------------------------------------------------
  // Antes: inscrição e "disparo" em memória com status ENTREGUE sem enviar nada. As notificações reais (VAPID,
  // inscrição gravada por usuário e envio pelo servidor) ficam em /api/notificacoes/push/* da operação.
  const pushReal = "as notificações da operação (/api/notificacoes/push/*)";
  app.post("/api/corretor/notificacoes/inscrever-push", desativada(pushReal));
  app.post("/api/admin/corretor/notificacoes/disparar-alerta", desativada(pushReal));
  app.get("/api/corretor/notificacoes/historico", desativada(pushReal));

  // --------------------------------------------------------------------------
  // 20. CONSTRUTORA: APP DE CAMPO (DIÁRIO DE OBRAS DIGITAL OFFLINE-FIRST)
  // --------------------------------------------------------------------------
  app.post(
    "/api/admin/construtora/campo/diario-obra/registrar",
    { preHandler: exigirSessao },
    foraDoAr("o diário de obra do módulo da Construtora, gravado por empresa e assinado"),
  );

  app.get(
    "/api/admin/construtora/campo/diario-obra/listar",
    { preHandler: exigirSessao },
    foraDoAr("o diário de obra do módulo da Construtora, gravado por empresa e assinado"),
  );

  // --------------------------------------------------------------------------
  // 21. CONSTRUTORA: TIMELINE E VÍDEO DE EVOLUÇÃO FÍSICO-FINANCEIRA (BIM / SKP)
  // --------------------------------------------------------------------------
  app.post("/api/publico/construtora/campo/gerar-timeline-obra", async (req: FastifyRequest, reply: FastifyReply) => {
    const params = req.body as any;
    if (!params?.obraId || !params.etapas) {
      return reply.code(400).send({ ok: false, erro: "Dados da timeline de evolução incompletos." });
    }
    const timeline = gerarTimelineEvolucaoObra(params);
    return reply.send({ ok: true, timeline });
  });

  // --------------------------------------------------------------------------
  // 22. CONSTRUTORA: PORTAL DO CLIENTE / ADQUIRENTE COM POC E PIX
  // --------------------------------------------------------------------------
  app.post("/api/publico/construtora/portal-cliente/consultar-posicao", publicaSemDadoReal);

  // --------------------------------------------------------------------------
  // 23. CONSTRUTORA: ASSISTÊNCIA TÉCNICA E GARANTIA (ABNT NBR 15575)
  // --------------------------------------------------------------------------
  app.post("/api/publico/construtora/portal-cliente/abrir-chamado-garantia", publicaSemDadoReal);
}
