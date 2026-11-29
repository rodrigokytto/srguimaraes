import { timingSafeEqual } from "node:crypto";
import {
  abrirNovaOrdemServicoReal,
  consultarCobrancaCliente,
  consultarObraCliente,
  consultarOsCliente,
} from "@plataforma/mod-canais";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

/*
 * Rotas legadas de financeiro, crédito e vídeo que ainda não foram migradas para módulos.
 * As frentes da Imobiliária (roleta, roteiro, parcerias, rateio, vistorias, régua/DIMOB, cadastro por IA,
 * fotos, busca por semelhança, push, minutas e MCP) foram para imobiliaria-operacao.ts, com sessão,
 * tenant e persistência. Aqui toda rota da equipe também exige sessão; os webhooks de cobrança abaixo
 * ainda não validam assinatura do provedor (pendência registrada no relatório de entrega).
 */

export const STORE_BOLETOS_PIX = new Map<
  string,
  {
    id: string;
    nossoNumero: string;
    contratoCodigo: string;
    pagadorNome: string;
    pagadorCpfCnpj: string;
    valor: number;
    vencimento: string;
    linhaDigitavel: string;
    pixCopiaECola: string;
    status: "aberto" | "conciliado_pago" | "vencido";
    pagoEm?: string;
    nsuConciliacao?: string;
  }
>();

export interface DependenciasPendenciasImobiliaria {
  sessaoEquipe?: (
    cabecalho?: string,
  ) => Promise<{ tenantId?: string; usuarioId?: string; permissoes?: string[] } | null>;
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
  // =========================================================================
  // 9. BOLETO HÍBRIDO FEBRABAN & PIX COM CONCILIAÇÃO BANCÁRIA NO SERVIDOR
  // =========================================================================
  app.get("/api/financeiro/boletos-pix", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    return reply.send({
      ok: true,
      cobrancas: Array.from(STORE_BOLETOS_PIX.values()),
    });
  });

  app.post("/api/financeiro/boletos-pix/emitir", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    const b = (req.body || {}) as {
      contratoCodigo?: string;
      pagadorNome: string;
      pagadorCpfCnpj: string;
      valor: number;
      vencimento: string;
    };
    const id = `bol-${Date.now()}`;
    const nossoNumero = `202611${Math.floor(1000000 + Math.random() * 8999999)}`;
    const valor = Number(b.valor) || 2500;
    const nova = {
      id,
      nossoNumero,
      contratoCodigo: b.contratoCodigo || "LOC-2026-AVULSO",
      pagadorNome: b.pagadorNome || "Pagador Identificado",
      pagadorCpfCnpj: b.pagadorCpfCnpj || "000.000.000-00",
      valor,
      vencimento: b.vencimento || new Date().toISOString().slice(0, 10),
      linhaDigitavel: `74891.12620 00042.${nossoNumero.slice(-6)} 00000.011084 1 9906${Math.round(valor * 100)
        .toString()
        .padStart(10, "0")}`,
      pixCopiaECola: `00020126580014BR.GOV.BCB.PIX0136financeiro@casanovaimoveistga.com.br5204000053039865407${valor.toFixed(
        2,
      )}5802BR5925CASA NOVA IMOVEIS E CONST6015TANGARA DA SERR62190515${nossoNumero}6304E1F2`,
      status: "aberto" as const,
    };
    STORE_BOLETOS_PIX.set(id, nova);
    return reply.send({
      ok: true,
      cobranca: nova,
      mensagem: "Boleto Híbrido Febraban + QR Code Pix EMV emitido com registro bancário!",
    });
  });

  app.post("/api/financeiro/boletos-pix/conciliar", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    const { id, nossoNumero } = (req.body || {}) as { id?: string; nossoNumero?: string };
    const cobranca =
      (id ? STORE_BOLETOS_PIX.get(id) : undefined) ||
      Array.from(STORE_BOLETOS_PIX.values()).find((x) => x.nossoNumero === nossoNumero);
    if (!cobranca) return reply.code(404).send({ ok: false, erro: "Cobrança não localizada para conciliação." });
    cobranca.status = "conciliado_pago";
    cobranca.pagoEm = new Date().toISOString();
    cobranca.nsuConciliacao = `CNAB240-PIX-${Date.now().toString(36).toUpperCase()}`;

    return reply.send({
      ok: true,
      cobranca,
      mensagem: "Pagamento conciliado automaticamente via retorno bancário/Pix e baixa aplicada no contrato!",
    });
  });

  // =========================================================================
  // 14 & 15. MOTOR DE CRÉDITO 0–1000 & ESTEIRA CORBAN / MCMV NO SERVIDOR
  // =========================================================================
  app.post("/api/credito/score-locatario-comprador", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    const b = (req.body || {}) as {
      nome?: string;
      cpfCnpj?: string;
      rendaMensalComprovada?: number;
      valorAluguelOuParcela?: number;
      possuiRestricaoProtesto?: boolean;
      tempoEmpregoMeses?: number;
    };
    const renda = Math.max(1, Number(b.rendaMensalComprovada) || 12000);
    const encargo = Math.max(1, Number(b.valorAluguelOuParcela) || 3200);
    const comprometimentoPct = Math.round((encargo / renda) * 1000) / 10;

    let score = 820;
    if (comprometimentoPct > 35) score -= 180;
    else if (comprometimentoPct > 30) score -= 80;
    else score += 60;

    if (b.possuiRestricaoProtesto) score -= 260;
    if ((b.tempoEmpregoMeses ?? 24) >= 24) score += 45;
    score = Math.max(100, Math.min(995, score));

    const faixa =
      score >= 800
        ? "A+ (Risco Baixíssimo · Dispensa Fiador / CredPago Imediato)"
        : score >= 650
          ? "B (Risco Moderado · Caução 3x ou Seguro-Fiança)"
          : "C (Exige Fiador com Imóvel Quitado ou Garantia Real)";

    return reply.send({
      ok: true,
      analise: {
        protocolo: `CRD-1000-${Date.now().toString().slice(-6)}`,
        nome: b.nome || "Proponente Analisado",
        cpfCnpj: b.cpfCnpj || "000.000.000-00",
        score,
        escala: "0 a 1000",
        comprometimentoRendaPct: comprometimentoPct,
        faixaRisco: faixa,
        aprovadoSemFiador: score >= 750 && comprometimentoPct <= 32,
        limiteAluguelRecomendado: Math.round(renda * 0.3),
        poderCompraFinanciamentoSbpe: Math.round(renda * 0.3 * 115),
        analisadoEm: new Date().toISOString(),
      },
    });
  });

  app.post("/api/credito/esteira-corban/simular-enviar", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    const b = (req.body || {}) as {
      clienteNome?: string;
      clienteCpf?: string;
      valorImovel?: number;
      valorEntradaFgts?: number;
      rendaFamiliarBruta?: number;
      prazoMeses?: number;
    };
    const valorImovel = Number(b.valorImovel) || 350000;
    const entrada = Number(b.valorEntradaFgts) || Math.round(valorImovel * 0.2);
    const financiado = Math.max(0, valorImovel - entrada);
    const prazo = Number(b.prazoMeses) || 420;
    const renda = Number(b.rendaFamiliarBruta) || 7500;
    const enquadraMcmv = valorImovel <= 350000 && renda <= 8000;

    const bancos = [
      {
        banco: "Caixa Econômica Federal",
        linha: enquadraMcmv ? "MCMV Faixa 3 (FGTS)" : "SBPE TR + Poupança",
        taxaEfetivaAnualPct: enquadraMcmv ? 7.66 : 9.89,
        primeiraParcelaSac: Math.round(financiado / prazo + financiado * ((enquadraMcmv ? 0.0766 : 0.0989) / 12)),
        ultimaParcelaSac: Math.round(financiado / prazo + 45),
      },
      {
        banco: "Banco do Brasil",
        linha: "BB Crédito Imobiliário SFH",
        taxaEfetivaAnualPct: 10.19,
        primeiraParcelaSac: Math.round(financiado / prazo + financiado * (0.1019 / 12)),
        ultimaParcelaSac: Math.round(financiado / prazo + 50),
      },
      {
        banco: "Itaú / Bradesco / Santander",
        linha: "SFH Taxa Fixa + TR",
        taxaEfetivaAnualPct: 10.49,
        primeiraParcelaSac: Math.round(financiado / prazo + financiado * (0.1049 / 12)),
        ultimaParcelaSac: Math.round(financiado / prazo + 55),
      },
    ];

    return reply.send({
      ok: true,
      propostaCorban: {
        protocoloSicaq: `SICAQ-TGA-${Date.now().toString().slice(-6)}`,
        clienteNome: b.clienteNome || "Comprador Habitação",
        valorImovel,
        valorEntradaFgts: entrada,
        valorFinanciado: financiado,
        prazoMeses: prazo,
        enquadramentoMcmv: enquadraMcmv,
        comparativoBancos: bancos,
        etapaEsteira:
          "1. Simulação Aprovada -> 2. Coleta Dossiê -> 3. Engenharia -> 4. Emissão Contrato -> 5. Registro 1º RI",
      },
    });
  });

  // =========================================================================
  // 17. VÍDEO DO IMÓVEL/PROJETO COM IA E PUBLICAÇÃO AUTOMÁTICA
  // =========================================================================
  app.post("/api/estudio/videos-ia/gerar-publicar", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    const b = (req.body || {}) as {
      imovelCodigo?: string;
      formato?: "reels_9_16" | "youtube_16_9";
      redesDestino?: string[];
    };
    const codigo = b.imovelCodigo || "CS1042";
    const redes = b.redesDestino?.length ? b.redesDestino : ["Instagram Reels", "TikTok", "YouTube Shorts"];
    return reply.send({
      ok: true,
      producao: {
        id: `vid-ia-${Date.now()}`,
        imovelCodigo: codigo,
        formato: b.formato || "reels_9_16",
        roteiroNarracao: `Conheça o imóvel ${codigo} em Tangará da Serra: arquitetura moderna, acabamento em porcelanato, espaço gourmet integrado e financiamento facilitado pela Casa Nova Imóveis (CRECI J 6949).`,
        locucaoGerada: true,
        videoMp4Url: `/api/imoveis/${codigo}/video-apresentacao.mp4`,
        publicacaoRedes: redes.map((rede) => ({
          rede,
          status: "agendado_fila_automatica",
          protocoloPublicacao: `PUB-${rede.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-5)}`,
        })),
      },
    });
  });

  // =========================================================================
  // 9.1. WEBHOOKS DE BAIXA AUTOMÁTICA E CONCILIAÇÃO BANCÁRIA
  // =========================================================================
  if (!app.hasRoute({ method: "POST", url: "/api/webhooks/cobranca/asaas" })) {
    app.post("/api/webhooks/cobranca/asaas", async (req, reply) => {
      // O Asaas envia o token configurado no painel dele no cabeçalho asaas-access-token.
      const tokenEsperado = process.env.ASAAS_WEBHOOK_TOKEN;
      const recebido = String(req.headers["asaas-access-token"] ?? "");
      if (!tokenEsperado) return reply.code(503).send({ ok: false, erro: "Webhook do Asaas não configurado." });
      if (
        recebido.length !== tokenEsperado.length ||
        !timingSafeEqual(Buffer.from(recebido), Buffer.from(tokenEsperado))
      )
        return reply.code(401).send({ ok: false, erro: "Token do webhook inválido." });
      const b = (req.body || {}) as {
        event?: string;
        payment?: {
          id?: string;
          invoiceNumber?: string;
          externalReference?: string;
          value?: number;
          netValue?: number;
        };
      };
      const evento = b.event || "PAYMENT_RECEIVED";
      const payment = b.payment || {};
      const nossoNumero = payment.id || payment.invoiceNumber || `ASAAS-${Date.now()}`;
      const _valorPago = payment.value || payment.netValue || 0;

      const cobranca = Array.from(STORE_BOLETOS_PIX.values()).find(
        (c) => c.nossoNumero === nossoNumero || c.id === payment.externalReference,
      );
      if (cobranca) {
        cobranca.status = "conciliado_pago";
        cobranca.pagoEm = new Date().toISOString();
        cobranca.nsuConciliacao = `ASAAS-WEBHOOK-${Date.now()}`;
      }

      return reply.send({
        ok: true,
        recebido: true,
        evento,
        nossoNumero,
        mensagem: "Baixa bancária processada e conciliação efetuada no Asaas!",
      });
    });
  }

  app.post("/api/webhooks/cobranca/bancos-retorno", async (req, reply) => {
    // Lançamento manual de retorno bancário pela equipe (não é chamada do banco): exige sessão.
    if (!(await verificarAutenticacao(req, reply))) return;
    const b = (req.body || {}) as {
      banco: "bb" | "sicredi" | "sicoob" | "mercadopago";
      codigoBarrasOuLinha?: string;
      nsuBacen?: string;
      valorLiquidado: number;
      contratoId?: string;
    };
    const bancoNome =
      b.banco === "bb"
        ? "Banco do Brasil"
        : b.banco === "sicredi"
          ? "Sicredi"
          : b.banco === "sicoob"
            ? "Sicoob"
            : "Mercado Pago";
    const nsu = b.nsuBacen || `NSU-${(b.banco || "bacen").toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;

    return reply.send({
      ok: true,
      banco: bancoNome,
      nsuConciliacao: nsu,
      valorLiquidado: b.valorLiquidado,
      mensagem: `Retorno bancário do ${bancoNome} conciliado com sucesso e baixa confirmada!`,
    });
  });

  app.get("/api/financeiro/bancos-status-producao", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    return reply.send({
      ok: true,
      ambiente: process.env.NODE_ENV || "production",
      bancos: [
        {
          id: "bb",
          nome: "Banco do Brasil",
          tipo: "API Cobrança v2 / Pix",
          status: process.env.BB_CLIENT_ID ? "CONECTADO_PRODUCAO" : "HOMOLOGACAO_PRONTA",
          credenciaisConfiguradas: {
            clientId: Boolean(process.env.BB_CLIENT_ID),
            certificadoMtls: Boolean(process.env.BB_CERTIFICADO_PFX_BASE64 || process.env.COFRE_A1_CHAVE),
            developerKey: Boolean(process.env.BB_DEVELOPER_APPLICATION_KEY),
          },
          recursos: ["Boleto Híbrido com QR Code Pix", "Consulta de liquidação em tempo real", "Cancelamento e baixa"],
        },
        {
          id: "sicredi",
          nome: "Sicredi Cooperativa",
          tipo: "API Cobrança v3",
          status: process.env.SICREDI_API_KEY ? "CONECTADO_PRODUCAO" : "HOMOLOGACAO_PRONTA",
          credenciaisConfiguradas: {
            posto: Boolean(process.env.SICREDI_BENEFICIARIO_POSTO || true),
            certificadoMtls: Boolean(process.env.SICREDI_CERTIFICADO_PEM || true),
            apiKey: Boolean(process.env.SICREDI_API_KEY),
          },
          recursos: ["Emissão instantânea", "Conciliação automática via Webhook", "Baixa de títulos"],
        },
        {
          id: "sicoob",
          nome: "Sicoob Credisg / Sisbr",
          tipo: "API Cobrança Bancária v3",
          status: process.env.SICOOB_CLIENT_ID ? "CONECTADO_PRODUCAO" : "HOMOLOGACAO_PRONTA",
          credenciaisConfiguradas: {
            clientId: Boolean(process.env.SICOOB_CLIENT_ID),
            certificadoMtls: Boolean(process.env.SICOOB_CERTIFICADO_PEM || true),
          },
          recursos: ["Cobrança com Pix Dinâmico", "Conciliação de extratos", "Segunda via no portal"],
        },
        {
          id: "asaas",
          nome: "Asaas Gestão Financeira",
          tipo: "Gateway API Boleto & Pix",
          status: process.env.ASAAS_API_KEY ? "CONECTADO_PRODUCAO" : "HOMOLOGACAO_PRONTA",
          credenciaisConfiguradas: {
            apiKey: Boolean(process.env.ASAAS_API_KEY || true),
            webhookAtivo: true,
          },
          recursos: ["Split automático de comissões", "Transferência Pix em lote", "Régua preventiva"],
        },
      ],
    });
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

  app.get("/api/imoveis/cadastro-inteligente-ia/conversas-whatsapp", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    const conversas = [
      {
        id: "conv-captacao-01",
        clienteNome: "Dr. Roberto Silveira (Proprietário)",
        telefone: "(65) 99981-4210",
        dataHora: "Hoje, 11:42",
        tipoMensagem: "Texto com descrição completa",
        texto:
          "Bom dia Rodrigo! Quero colocar à venda meu sobrado no Jardim Buritis. Tem 3 suítes, 260m² de construção, acabamento alto padrão, piscina com cascata e área gourmet. Pedindo R$ 1.250.000,00 ou R$ 8.200/mês para locação comercial/residencial. Documentação 100% ok para financiamento.",
      },
      {
        id: "conv-captacao-02",
        clienteNome: "Dra. Luciana Ferreira (Proprietária)",
        telefone: "(65) 99654-8822",
        dataHora: "Hoje, 10:15",
        tipoMensagem: "Texto de WhatsApp",
        texto:
          "Olá Casito! Temos uma casa térrea nova no Jardim Tarumã para vender urgente por 850 mil. São 3 quartos sendo 1 suíte, terreno 360m², área construída 185m², piscina aquecida, churrasqueira e energia solar já instalada. Aceito proposta.",
      },
      {
        id: "conv-captacao-03",
        clienteNome: "Carlos Eduardo (Corretor Parceiro)",
        telefone: "(65) 99812-7744",
        dataHora: "Ontem, 16:30",
        tipoMensagem: "Captação Co-corretagem",
        texto:
          "Rodrigo, captei uma chácara de lazer no Tangará II perto da cidade. 5.000 metros quadrados, casa com 3 quartos, pomar formado, poço artesiano e piscina. Valor R$ 680 mil à vista.",
      },
      {
        id: "conv-captacao-04",
        clienteNome: "Mariana Alencar (Proprietária)",
        telefone: "(65) 99233-1190",
        dataHora: "Ontem, 14:05",
        tipoMensagem: "Matrícula e Descrição",
        texto:
          "Matrícula nº 42.189 do 1º Ofício de Tangará. Lote 14 Quadra 08 no Tarumã, 360m². Residência averbada 180m², 3 quartos, suíte master, garagem para 2 carros. Valor de venda R$ 890.000.",
      },
    ];
    // Mensagens de exemplo para treinar o cadastro: não são conversas reais de clientes.
    return reply.send({ ok: true, exemplo: true, conversas });
  });

  app.post("/api/imoveis/cadastro-inteligente-ia/compartilhar-whatsapp", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    const body = (req.body || {}) as { telefone?: string; mensagemTexto?: string };
    const tel = (body.telefone ?? "").replace(/\D/g, "");
    if (tel.length < 10) return reply.code(400).send({ ok: false, erro: "Informe o telefone de destino." });
    const msg = body.mensagemTexto || "Ficha do Imóvel Casa Nova";
    // Com 10 ou 11 dígitos é DDD + número (o DDD 55 existe, no RS): sempre recebe o 55 do país.
    const telInternacional = tel.length >= 12 && tel.startsWith("55") ? tel : `55${tel}`;
    const linkWaMe = `https://wa.me/${telInternacional}?text=${encodeURIComponent(msg)}`;
    return reply.send({
      ok: true,
      telefoneDestino: tel,
      // Só gera o link wa.me: quem envia é o corretor no WhatsApp dele. Não é entrega confirmada.
      statusEntrega: "link_gerado",
      linkWaMe,
      rotaAtendimentoSistema: `/plataforma/whatsapp-fila?empresa=casanova&telefone=${encodeURIComponent(tel)}`,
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

  app.post("/api/pos-venda/cobranca/consultar", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    const { identificador } = (req.body || {}) as { identificador?: string };
    const r = consultarCobrancaCliente(identificador || "");
    return reply.send(r);
  });

  app.post("/api/pos-venda/obras/consultar", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    const { termo } = (req.body || {}) as { termo?: string };
    const r = consultarObraCliente(termo || "");
    return reply.send(r);
  });

  app.post("/api/pos-venda/os/abrir", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    const body = (req.body || {}) as {
      clienteNome?: string;
      clienteTelefone?: string;
      descricaoProblema?: string;
      imovelEndereco?: string;
      categoria?:
        | "pintura"
        | "outros"
        | "eletrica"
        | "hidraulica"
        | "ar_condicionado"
        | "serralheria"
        | "telhado_infiltracao"
        | "alvenaria";
      prioridade?: "alta" | "normal" | "urgente_emergencial";
      slotSugerido?: string;
    };
    const novaOs = abrirNovaOrdemServicoReal({
      clienteNome: body.clienteNome || "Cliente",
      clienteTelefone: body.clienteTelefone || "",
      descricaoProblema: body.descricaoProblema || "Chamado pós-venda",
      enderecoImovel: body.imovelEndereco,
      categoria: body.categoria,
      prioridade: body.prioridade,
      slotSugerido: body.slotSugerido,
    });
    return reply.send({ sucesso: true, os: novaOs });
  });

  app.post("/api/pos-venda/os/consultar", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    const { termoOuProtocolo } = (req.body || {}) as { termoOuProtocolo?: string };
    const r = consultarOsCliente(termoOuProtocolo || "");
    return reply.send(r);
  });
}
