import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

/*
 * Rotas legadas de financeiro, crédito, vídeo e pós-venda. As que guardavam dado em memória do processo ou
 * fingiam resultado (boleto e Pix montados aqui, conciliação manual, score fixo, esteira com taxa fixa, vídeo
 * "publicado", conversas de exemplo, OS em Map) respondem 410/503 e apontam para o fluxo real. Toda rota da equipe
 * exige sessão. O webhook do Asaas é só o real (imobiliaria-cobranca-asaas.ts).
 */

export interface DependenciasPendenciasImobiliaria {
  sessaoEquipe?: (
    cabecalho?: string,
  ) => Promise<{ tenantId?: string; usuarioId?: string; permissoes?: string[] } | null>;
  /** Chave da API do Asaas (padrão: ASAAS_API_KEY). Sem ela, a emissão responde 503. */
  chaveAsaas?: string;
}

export async function registrarRotasPendenciasImobiliaria(
  app: FastifyInstance,
  deps?: DependenciasPendenciasImobiliaria,
) {
  /** Exige sessão da equipe. Sem sessaoEquipe configurada, nega (nunca libera por padrão). */
  const verificarAutenticacao = async (req: FastifyRequest, reply: FastifyReply): Promise<boolean> => {
    const s = deps?.sessaoEquipe ? await deps.sessaoEquipe(req.headers.authorization) : null;
    if (!s) {
      reply.code(401).send({ ok: false, erro: "Acesso restrito à equipe autorizada. Faça login na plataforma." });
      return false;
    }
    return true;
  };
  /** Rota antiga que gravava em memória ou fingia resultado: exige sessão e aponta para o fluxo real. */
  const desativada = (destino: string) => async (req: FastifyRequest, reply: FastifyReply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    return reply.code(410).send({ ok: false, erro: `Rota desativada. Use ${destino}.` });
  };

  // =========================================================================
  // 9. BOLETO E PIX: SÓ PELA COBRANÇA REAL (ASAAS), GRAVADA POR EMPRESA
  // =========================================================================
  // Até 27/11/2026 estas rotas guardavam boletos num Map do processo, com nosso número sorteado, linha digitável e
  // Pix montados aqui e "conciliação" manual. A cobrança real é a do Asaas em imobiliaria-cobranca-asaas.ts:
  // emitida pelo provedor, gravada por empresa e baixada pelo webhook com token ou pelo extrato importado.
  app.get("/api/financeiro/boletos-pix", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    return reply.redirect("/api/locacao/cobrancas", 307);
  });

  app.post("/api/financeiro/boletos-pix/emitir", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    if (!(deps?.chaveAsaas ?? process.env.ASAAS_API_KEY))
      return reply.code(503).send({ ok: false, erro: "Integração Asaas não configurada (ASAAS_API_KEY)." });
    return reply.redirect("/api/locacao/cobrancas/emitir", 307);
  });

  app.post(
    "/api/financeiro/boletos-pix/conciliar",
    desativada("o webhook do Asaas ou a importação de extrato (/api/financeiro/conciliacao/importar-extrato)"),
  );

  // =========================================================================
  // 14 & 15. CRÉDITO E ESTEIRA CORBAN: SÓ PELOS FLUXOS REAIS
  // =========================================================================
  // O "score 0–1000" partia de 820 com renda padrão de R$ 12.000, e a esteira devolvia taxas fixas e protocolo
  // SICAQ inventado. Score só de birô (/api/credito/analisar-locatario); simulação com taxa do BCB ou da proposta
  // do banco na mesa Corban (/api/gestao-portal/corban/simular).
  app.post("/api/credito/score-locatario-comprador", desativada("/api/credito/analisar-locatario (birô contratado)"));
  app.post("/api/credito/esteira-corban/simular-enviar", desativada("/api/gestao-portal/corban/simular"));

  // =========================================================================
  // 17. VÍDEO DO IMÓVEL/PROJETO COM IA E PUBLICAÇÃO AUTOMÁTICA
  // =========================================================================
  // Respondia roteiro, URL de MP4 e protocolos de publicação sem gerar nem publicar nada.
  app.post("/api/estudio/videos-ia/gerar-publicar", desativada("o Estúdio (/api/estudio/*)"));

  // =========================================================================
  // 9.1. BAIXA BANCÁRIA
  // =========================================================================
  // O webhook do Asaas daqui era registrado antes do real e o encobria: baixava só no Map em memória. A recepção
  // real (token, baixa da cobrança gravada e repasse) é a de imobiliaria-cobranca-asaas.ts. O "retorno bancário"
  // manual inventava NSU e confirmava baixa sem tocar em cobrança nenhuma.
  app.post(
    "/api/webhooks/cobranca/bancos-retorno",
    desativada("a importação de extrato (/api/financeiro/conciliacao/importar-extrato)"),
  );

  // Só diz o que dá para saber daqui: se as credenciais existem no ambiente e se a plataforma tem integração com o
  // banco. Antes: "CONECTADO_PRODUCAO"/"HOMOLOGACAO_PRONTA", certificados e chave Asaas marcados com "|| true".
  app.get("/api/financeiro/bancos-status-producao", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    const bancos = [
      {
        id: "asaas",
        nome: "Asaas",
        integradoNaPlataforma: true,
        credenciais: {
          apiKey: Boolean(deps?.chaveAsaas ?? process.env.ASAAS_API_KEY),
          tokenWebhook: Boolean(process.env.ASAAS_WEBHOOK_TOKEN),
        },
      },
      {
        id: "bb",
        nome: "Banco do Brasil",
        integradoNaPlataforma: false,
        credenciais: {
          clientId: Boolean(process.env.BB_CLIENT_ID),
          developerKey: Boolean(process.env.BB_DEVELOPER_APPLICATION_KEY),
        },
      },
      {
        id: "sicredi",
        nome: "Sicredi",
        integradoNaPlataforma: false,
        credenciais: { apiKey: Boolean(process.env.SICREDI_API_KEY) },
      },
      {
        id: "sicoob",
        nome: "Sicoob",
        integradoNaPlataforma: false,
        credenciais: { clientId: Boolean(process.env.SICOOB_CLIENT_ID) },
      },
    ].map((b) => ({
      ...b,
      status: !b.integradoNaPlataforma
        ? "sem_integracao"
        : Object.values(b.credenciais).every(Boolean)
          ? "configurado"
          : "nao_configurado",
    }));
    return reply.send({ ok: true, bancos });
  });

  app.delete("/api/imoveis/cadastro-inteligente-ia/:id", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    // Esta rota não apagava nada e respondia "removido". Até ligar ao acervo, responde a verdade.
    return reply.code(501).send({
      ok: false,
      deletado: false,
      erro: "A exclusão por aqui ainda não está ligada ao acervo. Arquive o imóvel na tela Imóveis.",
    });
  });

  // Antes devolvia quatro conversas de exemplo com nomes e telefones inventados. Sem leitura do histórico real do
  // WhatsApp ligada aqui, a lista é vazia: o cadastro por texto aceita a mensagem colada pela equipe.
  app.get("/api/imoveis/cadastro-inteligente-ia/conversas-whatsapp", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    return reply.send({
      ok: true,
      conversas: [],
      aviso: "Conversas do WhatsApp não ligadas a esta tela. Cole o texto da mensagem para cadastrar.",
    });
  });

  app.post("/api/imoveis/cadastro-inteligente-ia/compartilhar-whatsapp", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    const body = (req.body || {}) as { telefone?: string; mensagemTexto?: string };
    const tel = (body.telefone ?? "").replace(/\D/g, "");
    if (tel.length < 10) return reply.code(400).send({ ok: false, erro: "Informe o telefone de destino." });
    const msg = body.mensagemTexto || "Ficha do Imóvel Guimarães";
    // Com 10 ou 11 dígitos é DDD + número (o DDD 55 existe, no RS): sempre recebe o 55 do país.
    const telInternacional = tel.length >= 12 && tel.startsWith("55") ? tel : `55${tel}`;
    const linkWaMe = `https://wa.me/${telInternacional}?text=${encodeURIComponent(msg)}`;
    return reply.send({
      ok: true,
      telefoneDestino: tel,
      // Só gera o link wa.me: quem envia é o corretor no WhatsApp dele. Não é entrega confirmada.
      statusEntrega: "link_gerado",
      linkWaMe,
      rotaAtendimentoSistema: `/plataforma/whatsapp-fila?empresa=guimaraes&telefone=${encodeURIComponent(tel)}`,
      enviadoEm: new Date().toISOString(),
      mensagem: "Link do WhatsApp pronto: abra para enviar a ficha ao cliente.",
    });
  });

  // O "boleto" daqui era um HTML com banco, valor e contrato fixos, aberto a qualquer um. O boleto/Pix real sai
  // da conexão bancária na Área do cliente.
  app.get("/api/locacao/regua-dimob/boleto-pdf", async (_req, reply) =>
    reply.code(410).send({
      ok: false,
      erro: "Boleto disponível só na Área do cliente, emitido pelo banco.",
      areaDoCliente: "/cliente",
    }),
  );

  // Pós-venda: as consultas e a abertura de OS liam e gravavam Maps do processo (mod-canais), sem empresa.
  // O fluxo real é o da Resolve (pedidos gravados por empresa) e o da cobrança Asaas.
  app.post("/api/pos-venda/cobranca/consultar", desativada("as cobranças da locação (/api/locacao/cobrancas)"));
  app.post("/api/pos-venda/obras/consultar", desativada("a Construtora (acompanhamento de obra do cliente)"));
  app.post("/api/pos-venda/os/abrir", desativada("os pedidos da Resolve"));
  app.post("/api/pos-venda/os/consultar", desativada("os pedidos da Resolve"));
}
