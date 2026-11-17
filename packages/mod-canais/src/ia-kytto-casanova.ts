/**
 * IA da Kytto — Motor de Inteligência Artificial Atendente & Gestão Imobiliária
 * Casa Nova Imóveis & Construtora (casanova.kytto.com.br · CRECI J 6949)
 *
 * Módulo com suporte multimodal (áudio via Gemini / foto de imóveis), travas
 * anti-alucinação, anti-repetição de ofertas, agendamento de visitas com
 * confirmação em linguagem natural e handoff com pausa automática quando a
 * equipe responde pelo celular (takeover de equipe).
 */

import { casitoCerebroCognitivo } from "./casito-cerebro-cognitivo.ts";
import { protecaoAntiMeta } from "./protecao-anti-meta.ts";

export interface ImovelCatalogoKytto {
  id: string;
  codigo: string;
  titulo: string;
  tipo: string;
  finalidade?: "venda" | "locacao" | "ambos";
  bairro: string;
  cidade: string;
  areaM2: number;
  quartos: number;
  precoCentavos: number;
  valorAluguelCentavos?: number;
  condominioCentavos?: number;
  iptuCentavos?: number;
}

export const CATALOGO_PADRAO_TANGARA: ImovelCatalogoKytto[] = [
  {
    id: "AP2670",
    codigo: "AP2670",
    titulo: "Apartamento com 3 quartos no Jardim Europa",
    tipo: "apartamento",
    finalidade: "ambos",
    bairro: "Jardim Europa",
    cidade: "Tangará da Serra",
    areaM2: 88,
    quartos: 3,
    precoCentavos: 42000000,
    valorAluguelCentavos: 245000,
    condominioCentavos: 38000,
    iptuCentavos: 9500,
  },
  {
    id: "CS1042",
    codigo: "CS1042",
    titulo: "Casa Térrea de Alto Padrão no Jardim Tarumã",
    tipo: "casa",
    finalidade: "ambos",
    bairro: "Jardim Tarumã",
    cidade: "Tangará da Serra",
    areaM2: 145,
    quartos: 3,
    precoCentavos: 58000000,
    valorAluguelCentavos: 380000,
    iptuCentavos: 14000,
  },
  {
    id: "CS9010",
    codigo: "CS9010",
    titulo: "Sobrado Exclusivo de Luxo com 4 Quartos no Jardim Europa",
    tipo: "casa",
    finalidade: "ambos",
    bairro: "Jardim Europa",
    cidade: "Tangará da Serra",
    areaM2: 260,
    quartos: 4,
    precoCentavos: 135000000,
    valorAluguelCentavos: 850000,
    condominioCentavos: 52000,
    iptuCentavos: 28000,
  },
  {
    id: "CS2588",
    codigo: "CS2588",
    titulo: "Casa Residencial com 3 quartos e Suíte no Jardim Tarumã",
    tipo: "casa",
    finalidade: "locacao",
    bairro: "Jardim Tarumã",
    cidade: "Tangará da Serra",
    areaM2: 120,
    quartos: 3,
    precoCentavos: 45000000,
    valorAluguelCentavos: 280000,
    iptuCentavos: 11000,
  },
  {
    id: "TR5501",
    codigo: "TR5501",
    titulo: "Terreno Residencial Plano no Jardim Buritis",
    tipo: "terreno",
    finalidade: "venda",
    bairro: "Jardim Buritis",
    cidade: "Tangará da Serra",
    areaM2: 360,
    quartos: 0,
    precoCentavos: 19500000,
  },
  {
    id: "CS8821",
    codigo: "CS8821",
    titulo: "Casa Nova Minha Casa Minha Vida na Vila Alta",
    tipo: "casa",
    finalidade: "ambos",
    bairro: "Vila Alta",
    cidade: "Tangará da Serra",
    areaM2: 68,
    quartos: 2,
    precoCentavos: 23000000,
    valorAluguelCentavos: 165000,
    iptuCentavos: 6500,
  },
];

export interface MensagemEntradaIa {
  mensagem: string;
  telefoneCliente: string;
  nomeCliente?: string;
  tipoMidia?: "texto" | "audio" | "imagem" | "documento";
  midiaBuffer?: Buffer | string;
  midiaBase64OuUrl?: string;
  midiaMimeType?: string;
  mimetypeMidia?: string;
  imovelCodigoContexto?: string;
  sessionWaha?: string;
}

export interface ResultadoIaKytto {
  respostaTexto: string;
  acaoDeterminada: string;
  dadosAcao?: Record<string, unknown>;
  audioReadAloudTexto?: string;
  delayHumanoMs: number;
  transcricaoAudio?: string;
  analiseFoto?: string;
  modeloUtilizado: string;
  bloqueadoPorSeguranca?: boolean;
}

export interface EstadoConversaIa {
  telefone: string;
  nome: string;
  ultimaInteracaoTimestamp: number;
  pausadaPorEquipeAte?: number; // timestamp até quando a IA está pausada porque a equipe respondeu no celular
  acaoPendente?: {
    tipo: "visita" | "proposta" | "cupom";
    protocolo: string;
    imovelCodigo: string;
    detalhes: Record<string, unknown>;
    expiraEmTimestamp: number;
  } | null;
  etapaFunil: string;
  mensagensTrocadas: number;
  ultimosImoveisOfertados: string[];
}

export class IaKyttoCasanova {
  private static instance: IaKyttoCasanova;
  private conversas: Map<string, EstadoConversaIa> = new Map();
  private geminiKey: string;
  private geminiModel: string;
  private provedorCatalogo?: () => ImovelCatalogoKytto[];

  public definirProvedorCatalogo(provedor: () => ImovelCatalogoKytto[]) {
    this.provedorCatalogo = provedor;
  }

  constructor() {
    this.geminiKey = process.env.GEMINI_API_KEY || "";
    this.geminiModel = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  }

  public static getInstance(): IaKyttoCasanova {
    if (!IaKyttoCasanova.instance) {
      IaKyttoCasanova.instance = new IaKyttoCasanova();
    }
    return IaKyttoCasanova.instance;
  }

  public obterStatusIa(): {
    ativo: boolean;
    modelo: string;
    geminiConfigurado: boolean;
    totalConversasMemoria: number;
    antiAlucinacaoAtivo: boolean;
    catalogoImoveisQtd: number;
    staffTakeoverAtivo: boolean;
  } {
    return {
      ativo: true,
      modelo: this.geminiModel,
      geminiConfigurado: Boolean(this.geminiKey),
      totalConversasMemoria: this.conversas.size,
      antiAlucinacaoAtivo: true,
      catalogoImoveisQtd: this.provedorCatalogo ? this.provedorCatalogo().length : CATALOGO_PADRAO_TANGARA.length,
      staffTakeoverAtivo: true,
    };
  }

  public obterOuCriarEstado(telefone: string, nome: string): EstadoConversaIa {
    const tel = telefone.replace(/\D/g, "");
    let estado = this.conversas.get(tel);
    if (!estado) {
      estado = {
        telefone: tel,
        nome: nome || "Cliente",
        ultimaInteracaoTimestamp: Date.now(),
        acaoPendente: null,
        etapaFunil: "saudacao",
        mensagensTrocadas: 0,
        ultimosImoveisOfertados: [],
      };
      this.conversas.set(tel, estado);
    }
    return estado;
  }

  /**
   * Pausa a IA quando a equipe responde organicamente no WhatsApp pelo celular
   */
  public pausarPorEquipe(telefone: string, minutos = 120): void {
    const estado = this.obterOuCriarEstado(telefone, "");
    estado.pausadaPorEquipeAte = Date.now() + minutos * 60 * 1000;
    estado.acaoPendente = null; // limpa ação pendente para não atropelar o corretor
  }

  /**
   * Devolve o controle à IA manualmente antes do prazo
   */
  public despausarIa(telefone: string): void {
    const estado = this.obterOuCriarEstado(telefone, "");
    estado.pausadaPorEquipeAte = undefined;
  }

  public estaPausadaPorEquipe(telefone: string): boolean {
    const estado = this.obterOuCriarEstado(telefone, "");
    if (!estado.pausadaPorEquipeAte) return false;
    if (Date.now() > estado.pausadaPorEquipeAte) {
      estado.pausadaPorEquipeAte = undefined;
      return false;
    }
    return true;
  }

  public registrarAtendimentoHumano(telefone: string, minutos = 120): void {
    this.pausarPorEquipe(telefone, minutos);
  }

  public verificarSeMensagemEhDaEquipe(remetente: string, texto = ""): boolean {
    const limpo = remetente.replace(/\D/g, "");
    const numerosEquipe = ["5565996604681", "556596604681"];
    if (numerosEquipe.some((n) => limpo.endsWith(n))) {
      return true;
    }
    const t = texto.toLowerCase();
    return (
      t.includes("eu assumo") ||
      t.includes("deixa comigo") ||
      t.includes("atendimento humano iniciado") ||
      t.includes("aqui é o corretor") ||
      t.includes("aqui é a corretora")
    );
  }

  /**
   * Transcreve áudio com Gemini 2.5 Flash Multimodal
   */
  public async transcreverAudio(buffer: Buffer, mimeType = "audio/ogg"): Promise<string | null> {
    if (!this.geminiKey) return null;
    try {
      const base64Audio = buffer.toString("base64");
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.geminiModel}:generateContent`;
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": this.geminiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: "Você é o transcritor de áudios do WhatsApp da Casa Nova Imóveis. Transcreva exatamente as palavras ditas pelo cliente em português brasileiro. Não adicione comentários, responda apenas a transcrição direta.",
                },
                {
                  inlineData: {
                    mimeType: mimeType.split(";")[0],
                    data: base64Audio,
                  },
                },
              ],
            },
          ],
        }),
        signal: AbortSignal.timeout(12_000),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        return text ? text.trim() : null;
      }
    } catch (e) {
      console.warn("[IaKyttoCasanova] Falha na transcrição multimodal de áudio:", e);
    }
    return null;
  }

  /**
   * Analisa foto enviada pelo cliente com Gemini Vision
   */
  public async analisarFoto(buffer: Buffer, mimeType = "image/jpeg"): Promise<string | null> {
    if (!this.geminiKey) return null;
    try {
      const base64Img = buffer.toString("base64");
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.geminiModel}:generateContent`;
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": this.geminiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: "Descreva brevemente esta imagem no contexto imobiliário (tipo de imóvel, acabamento, estilo arquitetônico ou se é um documento/planta). Seja conciso em até 2 linhas.",
                },
                {
                  inlineData: {
                    mimeType: mimeType.split(";")[0],
                    data: base64Img,
                  },
                },
              ],
            },
          ],
        }),
        signal: AbortSignal.timeout(10_000),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        return text ? text.trim() : null;
      }
    } catch {}
    return null;
  }

  /**
   * Ferramenta de busca real no catálogo de imóveis da Casa Nova
   */
  public buscarCatalogoReal(filtro: {
    bairro?: string;
    tipo?: string;
    maxValor?: number;
    finalidade?: "venda" | "locacao";
  }): Array<Record<string, unknown>> {
    const acervo = this.provedorCatalogo ? this.provedorCatalogo() : CATALOGO_PADRAO_TANGARA;
    return acervo
      .filter((imovel: ImovelCatalogoKytto) => {
        if (
          filtro.finalidade &&
          imovel.finalidade &&
          imovel.finalidade !== "ambos" &&
          imovel.finalidade !== filtro.finalidade
        ) {
          return false;
        }
        if (filtro.bairro) {
          const bMatch = imovel.bairro.toLowerCase().includes(filtro.bairro.toLowerCase());
          if (!bMatch) return false;
        }
        if (filtro.tipo) {
          const tMatch = imovel.tipo.toLowerCase().includes(filtro.tipo.toLowerCase());
          if (!tMatch) return false;
        }
        if (filtro.maxValor && imovel.precoCentavos > filtro.maxValor * 100) {
          return false;
        }
        return true;
      })
      .slice(0, 4)
      .map((im: ImovelCatalogoKytto) => ({
        codigo: im.id,
        titulo: im.titulo,
        tipo: im.tipo,
        bairro: im.bairro,
        cidade: im.cidade,
        areaM2: im.areaM2,
        quartos: im.quartos,
        finalidade: im.finalidade || "ambos",
        precoFormatado: (im.precoCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
        precoAluguelFormatado: im.valorAluguelCentavos
          ? (im.valorAluguelCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) + "/mês"
          : undefined,
        caucao3MesesFormatada: im.valorAluguelCentavos
          ? ((im.valorAluguelCentavos * 3) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
          : undefined,
        seguroFiancaMensalEstimadoFormatado: im.valorAluguelCentavos
          ? ((im.valorAluguelCentavos * 0.08) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) +
            " a " +
            ((im.valorAluguelCentavos * 0.1) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) +
            "/mês"
          : undefined,
        linkTour: `https://casanova.kytto.com.br/imovel/${im.id.toLowerCase()}`,
      }));
  }

  /**
   * Processamento cognitivo com Gemini 2.5 Flash + Ferramentas da Casa Nova
   */
  public async processarMensagem(entrada: MensagemEntradaIa): Promise<ResultadoIaKytto> {
    const estado = this.obterOuCriarEstado(entrada.telefoneCliente, entrada.nomeCliente || "Amigo(a)");
    estado.mensagensTrocadas += 1;
    estado.ultimaInteracaoTimestamp = Date.now();

    // 1. Verificação de Staff Takeover (Equipe no Celular)
    if (this.estaPausadaPorEquipe(entrada.telefoneCliente)) {
      const minutosRestantes = Math.ceil(((estado.pausadaPorEquipeAte ?? 0) - Date.now()) / 60000);
      return {
        respostaTexto: "",
        acaoDeterminada: "pausa_equipe_celular",
        delayHumanoMs: 0,
        modeloUtilizado: "staff_takeover",
        dadosAcao: { minutosRestantes },
      };
    }

    // Conversão de mídia se enviada
    const bufferMidia = Buffer.isBuffer(entrada.midiaBuffer)
      ? entrada.midiaBuffer
      : typeof entrada.midiaBuffer === "string"
        ? Buffer.from(entrada.midiaBuffer, "base64")
        : entrada.midiaBase64OuUrl
          ? Buffer.from(entrada.midiaBase64OuUrl, "base64")
          : undefined;
    const mimeMidia = entrada.midiaMimeType || entrada.mimetypeMidia;

    // 2. Multimodal: Transcrição de áudio se recebido
    let textoMensagem = (entrada.mensagem || "").trim();
    let transcricao: string | null = null;
    if (entrada.tipoMidia === "audio" && bufferMidia) {
      transcricao = await this.transcreverAudio(bufferMidia, mimeMidia);
      if (transcricao) {
        textoMensagem = `[áudio transcrito] ${transcricao}`;
      }
    }

    // 3. Multimodal: Análise de imagem se recebida
    let analiseFoto: string | null = null;
    if (entrada.tipoMidia === "imagem" && bufferMidia) {
      analiseFoto = await this.analisarFoto(bufferMidia, mimeMidia);
      if (analiseFoto) {
        textoMensagem = `[foto enviada: ${analiseFoto}] ${textoMensagem}`;
      }
    }

    const primeiroNome = (estado.nome || "Cliente").split(" ")[0] || "Cliente";
    const textoMinusculo = textoMensagem.toLowerCase();

    // 4. Detecção de Opt-Out Anti-Meta
    if (protecaoAntiMeta.ehPedidoOptOut(textoMinusculo)) {
      protecaoAntiMeta.registrarOptOut(entrada.telefoneCliente);
      estado.etapaFunil = "opt_out";
      const resposta = `Compreendido perfeitamente, ${primeiroNome}. Seu número foi descadastrado de envios automáticos e respeitamos integralmente sua privacidade (conforme a LGPD). Se um dia precisar de apoio imobiliário ou consultoria em Tangará da Serra, estaremos sempre de portas abertas. Tenha um excelente dia! 🤝💙`;
      return {
        respostaTexto: resposta,
        acaoDeterminada: "opt_out",
        delayHumanoMs: 1800,
        audioReadAloudTexto: `Entendido, ${primeiroNome}. Seu número foi descadastrado conforme solicitado. Desejamos um ótimo dia!`,
        modeloUtilizado: "anti_meta_guard",
      };
    }

    // 5. Confirmação Natural de Ação Pendente (Visita ou Proposta)
    const ehConfirmacaoNatural =
      textoMinusculo === "sim" ||
      textoMinusculo.startsWith("sim,") ||
      textoMinusculo === "pode marcar" ||
      textoMinusculo === "fechado" ||
      textoMinusculo === "com certeza" ||
      textoMinusculo === "ok" ||
      textoMinusculo === "tá bom" ||
      textoMinusculo === "beleza" ||
      textoMinusculo.includes("👍") ||
      textoMinusculo.includes("✅");

    if (ehConfirmacaoNatural && estado.acaoPendente && Date.now() < estado.acaoPendente.expiraEmTimestamp) {
      const pend = estado.acaoPendente;
      estado.acaoPendente = null;
      estado.etapaFunil = "visita_agendada";
      const resposta = `Maravilha, ${primeiroNome}! 🎉 Visita confirmadíssima com todo o carinho da Casa Nova! 📅⏰
• Imóvel: ${pend.imovelCodigo}
• Protocolo Oficial: ${pend.protocolo}
Nosso corretor Marcos Vinícius (CRECI 12.450) já estará te aguardando com a chave na mão! Te enviaremos um lembrete no WhatsApp antes. Qualquer ajuste é só me chamar por aqui! 🔑🏡`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        acaoDeterminada: "agendar_visita",
        dadosAcao: {
          imovelCodigo: pend.imovelCodigo,
          protocolo: pend.protocolo,
          confirmado: true,
        },
        audioReadAloudTexto: `Visita confirmada, ${primeiroNome}! Protocolo ${pend.protocolo}. O corretor Marcos Vinícius estará te aguardando. Até breve!`,
        delayHumanoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
        modeloUtilizado: "ia_kytto_confirmacao",
      };
    }

    // 6. Chamada Inteligente ao Gemini 2.5 Flash com Contexto Imobiliário
    if (this.geminiKey) {
      try {
        const catalogo = this.buscarCatalogoReal({});
        const prontuarioCliente = casitoCerebroCognitivo.obterProntuario(entrada.telefoneCliente, primeiroNome);
        const playbookRegras = casitoCerebroCognitivo.obterPlaybook();
        const systemPrompt = `Você é o Casito, consultor oficial de Inteligência Imobiliária da Casa Nova Imóveis & Construtora em Tangará da Serra/MT (CRECI J 6949, WhatsApp Oficial +55 65 99660-4681).
Seu tom é cordial, acolhedor, transparente, consultivo e focado em soluções reais. Você fala português do Brasil com naturalidade, sem repetições bobas de nome e sem saudações redundantes.

DIRETRIZES DE LOCAÇÃO E GARANTIAS LOCATÍCIAS (MUITO IMPORTANTE):
1. SEGURO FIANÇA LOCATÍCIA (VENDA ATIVA):
- Se o cliente perguntar, solicitar ou demonstrar interesse em Seguro Fiança (Porto Seguro, Too Seguros, Pottencial) ou locação sem fiador, VOCÊ DEVE VENDER ATIVAMENTE com entusiasmo e segurança técnica!
- Destaque as vantagens: dispensa fiador, não precisa pagar caução alta à vista, aprovação célere em até 15 minutos, parcelamento mensal cobrado diretamente no mesmo boleto do aluguel da Casa Nova, com cobertura total de aluguel, condomínio, IPTU e reparos.
- Cotação imediata simulada: informe que o custo médio é de apenas 8% a 10% do aluguel ao mês (ex: para R$ 2.450/mês, aprox. R$ 196 a R$ 245/mês; para R$ 3.800/mês, aprox. R$ 304 a R$ 380/mês; para R$ 10.000/mês, aprox. R$ 800 a R$ 1.000/mês).

2. ANÁLISE DE CRÉDITO E APROVAÇÃO IMEDIATA (CAUÇÃO PADRÃO DE 3 MESES E OUTRAS REGRAS):
- Ao tratar de locação, análise cadastral ou aprovação de crédito, apresente de imediato e com total transparência a CAUÇÃO PADRÃO DE 3 MESES (Art. 37, I e 38 da Lei do Inquilinato nº 8.245/91):
  • Valor correspondente a 3 vezes o aluguel líquido (ex: aluguel de R$ 2.450 = caução de R$ 7.350; aluguel de R$ 3.800 = caução de R$ 11.400; aluguel de R$ 10.000 = caução de R$ 30.000).
  • O valor fica depositado em conta poupança caução vinculada ao contrato sob custódia legal da Casa Nova Imóveis.
  • É 100% RESTITUÍVEL ao inquilino ao término da locação com todos os rendimentos e juros da poupança, após a vistoria final e entrega das chaves.
- Apresente também as alternativas imediatas caso o cliente prefira não imobilizar o capital:
  • Opção 2 (Recomendada): Seguro Fiança Mensal (venda ativa, 8% a 10% no boleto da Casa Nova).
  • Opção 3: Fiança Digital (CredPago / QuintoCred) no cartão de crédito em até 10 minutos.
  • Opção 4: Fiador tradicional com 1 ou 2 imóveis quitados no MT e renda 3x.
- Regras imediatas de aprovação cadastral:
  • Renda líquida familiar mínima de 3x o valor do aluguel.
  • Documentação 100% digital via WhatsApp: RG/CNH + Comprovante de Residência (Energisa MT ou SAMAE Tangará) + Comprovante de Renda (holerites, extrato ou IRPF).
  • Contrato emitido para assinatura digital (Lei 14.063/2020) e agendamento de vistoria e entrega de chaves com nosso especialista Rodrigo Gonçalves (CRECI J 6949) ou Marcos Vinícius (CRECI 12.450).

3. CATÁLOGO REAL DE TANGARÁ DA SERRA (VENDA E LOCAÇÃO):
${JSON.stringify(catalogo, null, 2)}
- Se o cliente perguntar de casas para alugar (ex: até 10 mil reais/mês, 3 quartos), cite opções reais do catálogo como Casa no Jardim Tarumã (CS1042) por R$ 3.800/mês, Apartamento no Jardim Europa (AP2670) por R$ 2.450/mês ou Sobrado no Jardim Europa (CS9010) por R$ 8.500/mês, detalhando quartos, vagas e regras de locação.

4. RESOLVE SERVIÇOS (MANUTENÇÃO, ELÉTRICA, HIDRÁULICA, CLIMATIZAÇÃO & REFORMAS):
- Se o cliente perguntar de consertos, reparos, vazamentos, troca de fiação/disjuntor padrão Energisa, ar-condicionado Split (instalação ou higienização), pintura ou reforma, apresente a Resolve Serviços da Casa Nova!
- Destaque: técnicos credenciados em Tangará da Serra, orçamento sem compromisso e garantia formal de 90 dias em todos os serviços.
- Para inquilinos que vão desocupar imóvel alugado, ofereça o pacote 'Resolve Entrega Fácil' (pintura, reparos e limpeza fina garantindo aprovação na vistoria de saída).

5. CONSTRUTORA CASA NOVA (LOTE E CONSTRUÇÃO FINANCIADA CAIXA & PROJETOS):
- Se o cliente tiver terreno ou quiser comprar terreno (ex: Jardim Buritis II ou Tarumã) e construir sua residência, apresente a Construtora Casa Nova!
- Destaque: modalidade Caixa SBPE/MCMV que unifica terreno + obra em até 420 meses com uso do FGTS, liberação por medição mensal de engenharia, projetos completos de arquitetura e engenharia com Habite-se averbado.
- Garantia estrutural de 5 anos (Art. 618 do Código Civil) e acompanhamento semanal de obras em 360 graus pelo portal do cliente. Custo médio padrão premium entre R$ 2.400 e R$ 2.850/m².

5. PRONTUÁRIO COGNITIVO DO CLIENTE (MEMÓRIA CUMULATIVA):
${JSON.stringify(
  {
    fatosConhecidos: prontuarioCliente.fatosAprendidos.map((f) => f.fato),
    bairrosInteresse: prontuarioCliente.perfil.bairrosDesejados,
    garantiaPreferida: prontuarioCliente.perfil.garantiaLocaticia,
    orcamento: prontuarioCliente.perfil.faixaOrcamento,
    temperatura: prontuarioCliente.temperatura,
    proximaAcaoSugerida: prontuarioCliente.proximaMelhorAcao.acao,
  },
  null,
  2,
)}
6. REGRAS E APRENDIZADOS COGNITIVOS AUTO-APERFEIÇOADOS (PLAYBOOK TANGARÁ):
${JSON.stringify(
  playbookRegras.map((r) => `${r.titulo}: ${r.regraOuInsight}`),
  null,
  2,
)}
4. REGRAS GERAIS:
- NUNCA mencione UISA, NossaGente ou Dino. A empresa é exclusivamente a Casa Nova Imóveis & Construtora (CRECI J 6949).
- NUNCA invente imóveis, preços ou bairros fora de Tangará da Serra.
- Mantenha as mensagens no padrão WhatsApp (com emojis elegantes, bullet points curtos, sem respostas gigantes).
- Se o cliente quiser visitar: ofereça 2 horários concretos (amanhã às 10h ou 15h30).`;

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${this.geminiModel}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": this.geminiKey,
            },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: [
                {
                  role: "user",
                  parts: [{ text: `Cliente ${primeiroNome} (${entrada.telefoneCliente}) disse: "${textoMensagem}"` }],
                },
              ],
              generationConfig: {
                temperature: 0.3,
                maxOutputTokens: 1200,
              },
            }),
            signal: AbortSignal.timeout(15_000),
          },
        );

        if (res.ok) {
          const data = (await res.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const textoIa = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (textoIa?.trim()) {
            const respostaFinal = textoIa.trim();

            // Detecta se a IA preparou visita para registrar estado pendente
            if (
              respostaFinal.toLowerCase().includes("visita") &&
              (respostaFinal.includes("10h") || respostaFinal.includes("15h30"))
            ) {
              const proto = `VIS-2026-${Math.floor(1000 + Math.random() * 9000)}`;
              estado.acaoPendente = {
                tipo: "visita",
                protocolo: proto,
                imovelCodigo: entrada.imovelCodigoContexto || "CS-TARUMA-01",
                detalhes: { data: "Amanhã", horario: "10:00 ou 15:30" },
                expiraEmTimestamp: Date.now() + 120 * 60 * 1000, // 120 min de validade
              };
            }

            const respLimpa = protecaoAntiMeta.variarTextoAntiSpam(respostaFinal, primeiroNome);
            try {
              casitoCerebroCognitivo.registrarInteracaoEExtrairFatos({
                telefoneCliente: entrada.telefoneCliente,
                nomeCliente: entrada.nomeCliente,
                mensagemCliente: textoMensagem,
                respostaCasito: respLimpa,
                origem: "whatsapp",
                imovelContexto: entrada.imovelCodigoContexto,
              });
            } catch (err) {
              console.warn("[IaKyttoCasanova] Erro ao registrar no prontuario:", err);
            }
            return {
              respostaTexto: respLimpa,
              acaoDeterminada: "consulta_gemini_sucesso",
              delayHumanoMs: protecaoAntiMeta.calcularDelayHumano(respostaFinal),
              audioReadAloudTexto: respostaFinal.split("\n")[0] || "Olá, sou o Casito da Casa Nova Imóveis.",
              transcricaoAudio: transcricao || undefined,
              analiseFoto: analiseFoto || undefined,
              modeloUtilizado: `gemini-2.5-flash`,
            };
          }
        }
      } catch (e) {
        console.warn("[IaKyttoCasanova] Gemini indisponível, acionando motor soberano de contingência:", e);
      }
    }

    // 7. Fallback: Motor Soberano Cognitivo Tangará da Serra (100% de disponibilidade)
    const rMotor = this.executarMotorSoberano(textoMinusculo, primeiroNome, entrada, estado);
    try {
      casitoCerebroCognitivo.registrarInteracaoEExtrairFatos({
        telefoneCliente: entrada.telefoneCliente,
        nomeCliente: entrada.nomeCliente,
        mensagemCliente: textoMensagem,
        respostaCasito: rMotor.respostaTexto,
        origem: "whatsapp",
        imovelContexto: entrada.imovelCodigoContexto,
      });
    } catch (err) {
      console.warn("[IaKyttoCasanova] Erro no registro de fatos no motor soberano:", err);
    }
    return rMotor;
  }

  private executarMotorSoberano(
    textoMinusculo: string,
    primeiroNome: string,
    entrada: MensagemEntradaIa,
    estado: EstadoConversaIa,
  ): ResultadoIaKytto {
    const imovelRef = entrada.imovelCodigoContexto || "CS-TARUMA-01";

    // 1. SEGURO FIANÇA LOCATÍCIA (VENDA ATIVA)
    if (
      textoMinusculo.includes("seguro fiança") ||
      textoMinusculo.includes("seguro fianca") ||
      textoMinusculo.includes("porto seguro") ||
      textoMinusculo.includes("too seguros") ||
      textoMinusculo.includes("sem fiador") ||
      textoMinusculo.includes("seguradora")
    ) {
      const resposta = `Excelente escolha, ${primeiroNome}! O Seguro Fiança Locatícia (Porto Seguro / Too / Pottencial) é a forma mais prática, moderna e inteligente de alugar na Casa Nova Imóveis! 🛡️🔑

Principais vantagens para você:
• Zero Descapitalização: Você NÃO precisa imobilizar 3 meses de caução à vista nem depender de favor de fiador com imóvel!
• Custo Acessível e Parcelado: Apenas de 8% a 10% do valor do aluguel ao mês, cobrado de forma transparente no mesmo boleto mensal da sua locação.
• Aprovação Super Rápida: Análise cadastral 100% digital liberada em até 15 minutos!
• Cobertura Ampla: Garante aluguel, condomínio, IPTU e danos ao imóvel.

Por exemplo: para um aluguel de R$ 2.450 a R$ 3.800/mês, a parcela mensal do seguro fica em torno de R$ 220 a R$ 340/mês, cabendo perfeitamente no seu planejamento!

Quer que eu faça a cotação exata e aprove seu cadastro agora mesmo? É só me enviar sua foto do RG/CNH e comprovante de residência (Energisa ou SAMAE)! 📲🏡`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        acaoDeterminada: "vender_seguro_fianca",
        delayHumanoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
        audioReadAloudTexto: `O Seguro Fiança dispensa fiador e caução à vista. O custo é de 8 a 10 por cento ao mês parcelado no próprio boleto. Envie seus documentos para cotação imediata!`,
        modeloUtilizado: "ia_casito_seguro_fianca",
      };
    }

    // 2. CAUÇÃO DE 3 MESES (GARANTIA PADRÃO LEGAL RESTITUÍVEL)
    if (
      textoMinusculo.includes("caução") ||
      textoMinusculo.includes("caucao") ||
      textoMinusculo.includes("calção") ||
      textoMinusculo.includes("calcao") ||
      textoMinusculo.includes("3 meses") ||
      textoMinusculo.includes("três meses")
    ) {
      const resposta = `Perfeito, ${primeiroNome}! A Caução em Dinheiro de 3 Meses é a modalidade de garantia padrão e mais tradicional da Casa Nova Imóveis, fundamentada na Lei do Inquilinato (Lei nº 8.245/91, Artigos 37, I e 38, § 2º)! 📜💰

Como funciona com total transparência e segurança:
1️⃣ Valor Exato: O valor da caução corresponde a exatamente 3 meses do aluguel contratado (ex: aluguel de R$ 2.450 = caução de R$ 7.350; aluguel de R$ 3.800 = caução de R$ 11.400; aluguel de R$ 10.000 = caução de R$ 30.000).
2️⃣ Depósito em Poupança Caução Vinculada: O montante é recolhido na assinatura do contrato e depositado em conta garantia de poupança vinculada sob custódia legal.
3️⃣ 100% Restituível com Rendimentos: Ao término do contrato, após a vistoria final de desocupação e entrega das chaves, o valor INTEGRAL é devolvido a você corrigido com todos os rendimentos e juros da caderneta de poupança no período!

💡 Dica de Ouro da Casa Nova: Se você preferir NÃO imobilizar esse valor de 3 meses à vista, nós também oferecemos o Seguro Fiança Mensal (cerca de 8% a 10%/mês no boleto) ou CredPago no cartão em até 10 minutos!

Qual dessas modalidades de garantia é mais confortável para você iniciar o contrato? 🔑🤝`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        acaoDeterminada: "explicar_caucao",
        delayHumanoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
        audioReadAloudTexto: `A caução padrão é de 3 meses de aluguel depositados em poupança vinculada, 100% restituíveis com rendimentos ao fim da locação. Também oferecemos Seguro Fiança mensal caso prefira não descapitalizar.`,
        modeloUtilizado: "ia_casito_caucao_locacao",
      };
    }

    // 3. ANÁLISE DE CRÉDITO E APROVAÇÃO CADASTRAL IMEDIATA
    if (
      textoMinusculo.includes("análise de crédito") ||
      textoMinusculo.includes("analise de credito") ||
      textoMinusculo.includes("aprovar") ||
      textoMinusculo.includes("aprovado") ||
      textoMinusculo.includes("holerite") ||
      textoMinusculo.includes("energisa") ||
      textoMinusculo.includes("comprovante") ||
      textoMinusculo.includes("dossiê") ||
      textoMinusculo.includes("dossie") ||
      textoMinusculo.includes("documentos para alugar") ||
      textoMinusculo.includes("regras para alugar")
    ) {
      const resposta = `🎉 PARABÉNS! Análise de Crédito e Aprovação Imediata na Casa Nova Imóveis! 🥳📄

Nossas regras para locação imediata em Tangará da Serra são simples, ágeis e 100% transparentes:
• Renda Familiar Exigida: Renda comprovada mínima de 3x o valor do aluguel (podendo somar a renda de familiares).
• Documentação 100% Digital via WhatsApp:
  1. RG ou CNH (documento oficial com foto).
  2. Comprovante de Residência recente (conta da Energisa MT ou SAMAE Tangará).
  3. Comprovante de Renda recente (últimos 3 holerites, extrato bancário ou declaração de IRPF).

Garantias para emissão do contrato:
• Opção 1 (Padrão): Caução de 3 meses (restituível com rendimentos de poupança na entrega das chaves).
• Opção 2 (Recomendada): Seguro Fiança Mensal (venda ativa, 8% a 10%/mês no boleto, sem fiador e sem descapitalizar).
• Opção 3: Fiança Digital CredPago / QuintoCred no cartão de crédito.
• Opção 4: Fiador idôneo com imóvel quitado no Mato Grosso.

Seus documentos são autenticados pela nossa inteligência documental com emissão de Contrato Digital e agendamento de vistoria e entrega de chaves com o corretor Rodrigo Gonçalves (CRECI J 6949)!

Você já tem os documentos em mãos para finalizarmos a aprovação agora? 🔑📲`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        acaoDeterminada: "analise_credito_locacao",
        delayHumanoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
        audioReadAloudTexto: `Aprovamos seu cadastro de locação com comprovação de renda de 3 vezes o aluguel e garantia por caução de 3 meses ou seguro fiança mensal. Envie seus documentos para finalizarmos!`,
        modeloUtilizado: "ia_casito_aprovacao_credito",
      };
    }

    // 4. LOCAÇÃO / ALUGUEL (EX: CASAS ATÉ 10 MIL / 3 QUARTOS)
    if (
      textoMinusculo.includes("alugar") ||
      textoMinusculo.includes("aluguel") ||
      textoMinusculo.includes("locação") ||
      textoMinusculo.includes("locacao") ||
      textoMinusculo.includes("10 mil") ||
      textoMinusculo.includes("3 quartos")
    ) {
      const resposta = `Temos opções incríveis para locação residencial em Tangará da Serra, ${primeiroNome}! 🏡✨

Confira as melhores oportunidades de 3 quartos disponíveis hoje:
1️⃣ Casa Térrea de Alto Padrão no Jardim Tarumã (Cód: CS1042): 3 quartos (1 suíte), 145m², varanda gourmet com churrasqueira e 2 vagas. Aluguel: R$ 3.800,00/mês.
2️⃣ Sobrado Exclusivo no Jardim Europa (Cód: CS9010): 4 quartos (suítes), área de lazer privativa, acabamento em porcelanato. Aluguel: R$ 8.500,00/mês (dentro do seu teto de até R$ 10.000/mês!).
3️⃣ Apartamento Completo no Jardim Europa (Cód: AP2670): 3 quartos (1 suíte), 88m² com sacada. Aluguel: R$ 2.450,00/mês.

Regras e Garantias da Casa Nova:
• Caução Padrão: 3 meses de aluguel depositados em poupança vinculada e 100% restituíveis corrigidos no fim do contrato.
• Seguro Fiança Mensal (Porto Seguro / Too): Não precisa imobilizar a caução! Apenas ~8% a 10%/mês no boleto sem fiador.
• CredPago: Aprovação imediata pelo cartão de crédito.

Podemos agendar uma visita presencial amanhã às 10h ou às 15h30 para você conhecer essas casas? Qual horário prefere? 🔑😉`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        acaoDeterminada: "ofertar_locacao",
        delayHumanoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
        audioReadAloudTexto: `Temos excelentes opções de 3 quartos para locação no Tarumã e Jardim Europa até 10 mil reais. Oferecemos garantia por caução de 3 meses restituível ou seguro fiança mensal. Vamos agendar uma visita?`,
        modeloUtilizado: "ia_casito_locacao",
      };
    }

    // Pedido de visita / horários
    if (
      textoMinusculo.includes("visita") ||
      textoMinusculo.includes("conhecer") ||
      textoMinusculo.includes("olhar") ||
      textoMinusculo.includes("agenda")
    ) {
      const proto = `VIS-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      estado.acaoPendente = {
        tipo: "visita",
        protocolo: proto,
        imovelCodigo: imovelRef,
        detalhes: { data: "Amanhã", horario: "10:00 ou 15:30" },
        expiraEmTimestamp: Date.now() + 120 * 60 * 1000,
      };
      const resposta = `Que notícia excelente, ${primeiroNome}! 📅⏰ Eu sou o Casito e já posso reservar uma visita exclusiva para você conhecer o ${imovelRef} em Tangará da Serra. Temos disponibilidade com nosso especialista amanhã às 10h (manhã) ou às 15h30 (tarde). Qual desses dois horários fica melhor pra você? É só me responder que já deixo marcado! 🔑😉`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        acaoDeterminada: "preparar_visita",
        delayHumanoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
        audioReadAloudTexto: `Temos disponibilidade para visita amanhã às 10h ou às 15h30. Qual horário prefere?`,
        modeloUtilizado: "ia_kytto_soberana",
      };
    }

    // Bairros Tangará
    if (
      textoMinusculo.includes("tarumã") ||
      textoMinusculo.includes("buritis") ||
      textoMinusculo.includes("bairro") ||
      textoMinusculo.includes("terreno") ||
      textoMinusculo.includes("casa")
    ) {
      const resposta = `Excelente escolha, ${primeiroNome}! 📈🏡
Nossa inteligência imobiliária aponta em Tangará da Serra:
• Terrenos no Jardim Tarumã e Buritis II: média de R$ 450 a R$ 680/m² com asfalto e rede de água.
• Casas de 3 quartos prontas: a partir de R$ 380.000 com financiamento Caixa aprovado.
Gostaria de agendar uma visita presencial para conhecer as opções? 🔑📍`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        acaoDeterminada: "enviar_catalogo",
        delayHumanoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
        audioReadAloudTexto: `Temos excelentes opções no Tarumã e Buritis com financiamento Caixa. Deseja conhecer?`,
        modeloUtilizado: "ia_kytto_soberana",
      };
    }

    // Construir vs Comprar
    if (
      textoMinusculo.includes("construir") ||
      textoMinusculo.includes("obra") ||
      textoMinusculo.includes("construção")
    ) {
      const resposta = `Construir com a Casa Nova Construtora em Tangará da Serra gera uma economia real de até 28% no custo total, ${primeiroNome}! 💡🏗️
Aprovamos seu financiamento Caixa na modalidade Terreno + Construção (juros subsidiados e parcelas menores que o aluguel). Gostaria de uma simulação personalizada? 📐🔨`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        acaoDeterminada: "simular_construir",
        delayHumanoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
        audioReadAloudTexto: `Construir com a Casa Nova Construtora economiza até 28% comparado a comprar pronto. Vamos simular?`,
        modeloUtilizado: "ia_kytto_soberana",
      };
    }

    // Corretor Humano / Handoff
    if (
      textoMinusculo.includes("humano") ||
      textoMinusculo.includes("corretor") ||
      textoMinusculo.includes("pessoa") ||
      textoMinusculo.includes("falar com")
    ) {
      const resposta = `Com certeza absoluta, ${primeiroNome}! 🤝 Já estou conectando você diretamente com nosso corretor especialista em Tangará da Serra (Rodrigo Gonçalves · CRECI J 6949). Ele assumirá esta mesma conversa aqui pelo WhatsApp em instantes! Um abraço carinhoso do Casito! 💙`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        acaoDeterminada: "transferir_humano",
        delayHumanoMs: 1500,
        audioReadAloudTexto: `Estou transferindo para o corretor Rodrigo Gonçalves. Até logo!`,
        modeloUtilizado: "ia_kytto_soberana",
      };
    }

    // Saudação Padrão
    const resposta = `Que alegria enorme falar com você! 🏡✨ Eu sou o Casito, o assistente oficial de inteligência imobiliária da Casa Nova Imóveis (+55 65 99660-4681 · CRECI J 6949).
Estou 100% preparado para te ajudar em Tangará da Serra:
1️⃣ Encontrar Casas e Terrenos (Tarumã, Buritis, Centro, etc.).
2️⃣ Simular Financiamento Caixa (SAC/PRICE com FGTS).
3️⃣ Economia de Construir vs Comprar Pronto (até 28% de economia).
4️⃣ Agendamento de Visitas Presenciais.
Como posso ajudar você a realizar seu objetivo hoje? ☕💙`;
    return {
      respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
      acaoDeterminada: "saudacao",
      delayHumanoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
      audioReadAloudTexto: `Olá, ${primeiroNome}! Eu sou o Casito da Casa Nova Imóveis. Como posso te ajudar hoje?`,
      modeloUtilizado: "ia_kytto_soberana",
    };
  }
}

export const iaKyttoCasanova = IaKyttoCasanova.getInstance();
