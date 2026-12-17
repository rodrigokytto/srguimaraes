import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { z } from "zod";
import { type EscopoIA, escopoIASchema } from "./escopo-documental.ts";

export class ErroConhecimento extends Error {}

export const documentoConhecimentoSchema = z
  .object({
    chave: z.string().uuid(),
    documentoId: z.string().uuid().optional(),
    titulo: z.string().trim().min(3).max(160),
    origem: z.string().trim().min(3).max(300),
    visibilidade: z.enum(["equipe", "restrito"]).default("restrito"),
    paginas: z
      .array(z.object({ numero: z.number().int().min(1).max(1000), texto: z.string().trim().min(10).max(20000) }))
      .min(1)
      .max(50),
  })
  .superRefine((d, ctx) => {
    if (new Set(d.paginas.map((p) => p.numero)).size !== d.paginas.length)
      ctx.addIssue({ code: "custom", message: "Cada página deve ter um número único." });
    if (d.paginas.reduce((n, p) => n + p.texto.length, 0) > 120000)
      ctx.addIssue({ code: "custom", message: "Limite de 120 mil caracteres por versão." });
  });
export type VersaoDocumental = {
  id: string;
  empresaId: string;
  documentoId: string;
  numero: number;
  titulo: string;
  origem: string;
  visibilidade: "equipe" | "restrito";
  estado: "rascunho" | "aprovado" | "retirado";
  hashConteudo: string;
  quantidadeTrechos: number;
  criadoEm: string;
  historico: { acao: string; autor: string; em: string }[];
};
type Documento = { id: string; empresaId: string; ultimaVersao: number; versaoAtivaId?: string; numeroAtivo?: number };
type Trecho = {
  id: string;
  empresaId: string;
  documentoId: string;
  versaoId: string;
  pagina: number;
  ordem: number;
  texto: string;
  busca: string;
};
export type FonteDocumental = {
  id: string;
  documentoId: string;
  versaoId: string;
  versao: number;
  pagina: number;
  titulo: string;
  origem: string;
  trecho: string;
  hashConteudo: string;
};
export type PesquisadorDocumental = (
  escopo: EscopoIA,
  consulta: string,
  restritos: boolean,
  limite: number,
) => Promise<string[]>;
export const normalizarPesquisaDocumental = (texto: string) =>
  texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const autorValido = (autor: string) => z.string().trim().min(1).max(160).parse(autor);

export class BaseConhecimento {
  private repo: RepositorioRegistros;
  private pesquisar?: PesquisadorDocumental;
  private producao: boolean;
  constructor(repo: RepositorioRegistros, pesquisar?: PesquisadorDocumental, producao = false) {
    this.repo = repo;
    this.pesquisar = pesquisar;
    this.producao = producao;
  }
  private validar(escopo: EscopoIA) {
    escopoIASchema.parse(escopo);
    if (this.producao && this.repo.modo !== "postgres")
      throw new ErroConhecimento("Base documental exige armazenamento persistente em produção.");
  }
  private async versao(tx: TransacaoRegistros, escopo: EscopoIA, id: string) {
    const v = await tx.obter<VersaoDocumental>("documento_versao", id);
    if (!v || v.empresaId !== escopo.empresaId) throw new ErroConhecimento("Versão indisponível.");
    return v;
  }
  async registrar(escopo: EscopoIA, autor: string, entrada: z.input<typeof documentoConhecimentoSchema>) {
    this.validar(escopo);
    autor = autorValido(autor);
    const dados = documentoConhecimentoSchema.parse(entrada);
    const { chave, ...conteudo } = dados;
    const hashConteudo = createHash("sha256").update(JSON.stringify(conteudo)).digest("hex");
    const partes: { pagina: number; texto: string }[] = [];
    for (const p of [...dados.paginas].sort((a, b) => a.numero - b.numero)) {
      let inicio = 0;
      while (inicio < p.texto.length) {
        let fim = Math.min(inicio + 1200, p.texto.length);
        if (fim < p.texto.length) {
          const espaco = p.texto.lastIndexOf(" ", fim);
          if (espaco > inicio + 600) fim = espaco;
        }
        const texto = p.texto.slice(inicio, fim).trim();
        if (texto) partes.push({ pagina: p.numero, texto });
        inicio = fim;
      }
    }
    return this.repo.transacao(escopo.tenantId, async (tx) => {
      const registroId = `${escopo.empresaId}:${chave}`;
      const anterior = await tx.obter<{ hash: string; versaoId: string }>("documento_ingestao", registroId);
      if (anterior) {
        if (anterior.hash !== hashConteudo) throw new ErroConhecimento("Esta chave já foi usada para outro conteúdo.");
        return this.versao(tx, escopo, anterior.versaoId);
      }
      const documento = dados.documentoId ? await tx.obter<Documento>("documento_base", dados.documentoId) : null;
      if (dados.documentoId && (!documento || documento.empresaId !== escopo.empresaId))
        throw new ErroConhecimento("Documento indisponível.");
      const d: Documento = documento ?? { id: randomUUID(), empresaId: escopo.empresaId, ultimaVersao: 0 };
      d.ultimaVersao++;
      const em = new Date().toISOString();
      const v: VersaoDocumental = {
        id: randomUUID(),
        empresaId: escopo.empresaId,
        documentoId: d.id,
        numero: d.ultimaVersao,
        titulo: dados.titulo,
        origem: dados.origem,
        visibilidade: dados.visibilidade,
        estado: "rascunho",
        hashConteudo,
        quantidadeTrechos: partes.length,
        criadoEm: em,
        historico: [{ acao: "registrado", autor, em }],
      };
      await tx.salvar("documento_base", d.id, escopo.empresaId, d);
      await tx.salvar("documento_versao", v.id, escopo.empresaId, v);
      for (const [i, p] of partes.entries()) {
        const t: Trecho = {
          id: `${v.id}:${i}`,
          empresaId: escopo.empresaId,
          documentoId: d.id,
          versaoId: v.id,
          pagina: p.pagina,
          ordem: i,
          texto: p.texto,
          busca: normalizarPesquisaDocumental(`${v.titulo} ${p.texto}`),
        };
        await tx.salvar("trecho_documental", t.id, escopo.empresaId, t);
      }
      await tx.salvar("documento_ingestao", registroId, escopo.empresaId, { hash: hashConteudo, versaoId: v.id });
      return v;
    });
  }
  async aprovar(escopo: EscopoIA, id: string, autor: string) {
    this.validar(escopo);
    autor = autorValido(autor);
    return this.repo.transacao(escopo.tenantId, async (tx) => {
      const v = await this.versao(tx, escopo, id),
        d = await tx.obter<Documento>("documento_base", v.documentoId);
      if (!d || d.empresaId !== escopo.empresaId || v.estado === "retirado")
        throw new ErroConhecimento("Versão indisponível.");
      if ((d.numeroAtivo ?? 0) > v.numero)
        throw new ErroConhecimento("Não é possível reativar uma versão anterior. Cadastre uma revisão.");
      if (d.versaoAtivaId === id) return v;
      v.estado = "aprovado";
      v.historico.push({ acao: "aprovado", autor, em: new Date().toISOString() });
      d.versaoAtivaId = id;
      d.numeroAtivo = v.numero;
      await tx.salvar("documento_versao", v.id, escopo.empresaId, v);
      await tx.salvar("documento_base", d.id, escopo.empresaId, d);
      return v;
    });
  }
  async retirar(escopo: EscopoIA, id: string, autor: string) {
    this.validar(escopo);
    autor = autorValido(autor);
    return this.repo.transacao(escopo.tenantId, async (tx) => {
      const v = await this.versao(tx, escopo, id);
      if (v.estado === "retirado") return;
      v.estado = "retirado";
      v.historico.push({ acao: "retirado", autor, em: new Date().toISOString() });
      await tx.salvar("documento_versao", v.id, escopo.empresaId, v);
      const d = await tx.obter<Documento>("documento_base", v.documentoId);
      if (d?.empresaId === escopo.empresaId && d.versaoAtivaId === id) {
        delete d.versaoAtivaId;
        await tx.salvar("documento_base", d.id, escopo.empresaId, d);
      }
    });
  }
  private async autorizada(tx: TransacaoRegistros, escopo: EscopoIA, v: VersaoDocumental, restritos: boolean) {
    if (v.empresaId !== escopo.empresaId || v.estado !== "aprovado" || (!restritos && v.visibilidade === "restrito"))
      return false;
    const d = await tx.obter<Documento>("documento_base", v.documentoId);
    return d?.empresaId === escopo.empresaId && d.versaoAtivaId === v.id;
  }
  async listar(escopo: EscopoIA, gerenciar: boolean, restritos: boolean) {
    this.validar(escopo);
    return this.repo.transacao(escopo.tenantId, async (tx) => {
      const lista = await tx.listar<VersaoDocumental>("documento_versao", escopo.empresaId),
        resultado = [];
      for (const v of lista) {
        const ativa = await this.autorizada(tx, escopo, v, restritos);
        if (gerenciar || ativa) resultado.push({ ...v, historico: gerenciar ? v.historico : [], ativa });
      }
      return resultado.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
    });
  }
  async obter(escopo: EscopoIA, id: string, gerenciar: boolean, restritos: boolean) {
    this.validar(escopo);
    return this.repo.transacao(escopo.tenantId, async (tx) => {
      const v = await this.versao(tx, escopo, id);
      if (!gerenciar && !(await this.autorizada(tx, escopo, v, restritos)))
        throw new ErroConhecimento("Versão indisponível.");
      const trechos = (await tx.listar<Trecho>("trecho_documental", escopo.empresaId))
        .filter((t) => t.versaoId === id)
        .sort((a, b) => a.ordem - b.ordem)
        .map(({ busca, ...t }) => t);
      return { ...v, historico: gerenciar ? v.historico : [], trechos };
    });
  }
  async buscar(escopo: EscopoIA, consulta: string, restritos: boolean): Promise<FonteDocumental[]> {
    this.validar(escopo);
    consulta = z.string().trim().min(2).max(300).parse(consulta);
    if (this.producao && !this.pesquisar)
      throw new ErroConhecimento("Pesquisa documental persistente não configurada.");
    const candidatos = this.pesquisar ? await this.pesquisar(escopo, consulta, restritos, 8) : null;
    return this.repo.transacao(escopo.tenantId, async (tx) => {
      let trechos: Trecho[] = [];
      if (candidatos) {
        for (const id of candidatos) {
          const t = await tx.obter<Trecho>("trecho_documental", id);
          if (t && t.empresaId === escopo.empresaId) trechos.push(t);
        }
      } else {
        const palavras =
          normalizarPesquisaDocumental(consulta)
            .match(/[a-z0-9]+/g)
            ?.filter(
              (p) =>
                p.length > 1 &&
                ![
                  "de",
                  "da",
                  "do",
                  "das",
                  "dos",
                  "em",
                  "um",
                  "uma",
                  "para",
                  "por",
                  "com",
                  "qual",
                  "quais",
                  "como",
                  "que",
                  "no",
                  "na",
                  "nos",
                  "nas",
                ].includes(p),
            ) ?? [];
        if (!palavras.length) return [];
        trechos = (await tx.listar<Trecho>("trecho_documental", escopo.empresaId)).filter((t) =>
          palavras.every((p) => t.busca.includes(p)),
        );
      }
      const fontes: FonteDocumental[] = [];
      for (const t of trechos) {
        const v = await tx.obter<VersaoDocumental>("documento_versao", t.versaoId);
        if (!v || !(await this.autorizada(tx, escopo, v, restritos))) continue;
        fontes.push({
          id: t.id,
          documentoId: v.documentoId,
          versaoId: v.id,
          versao: v.numero,
          pagina: t.pagina,
          titulo: v.titulo,
          origem: v.origem,
          trecho: t.texto,
          hashConteudo: v.hashConteudo,
        });
        if (fontes.length === 8) break;
      }
      return fontes;
    });
  }

  async semearPadrao(escopo: EscopoIA) {
    const docs = [
      {
        chave: "11111111-1111-4111-8111-111111111101",
        titulo: "POP-LOC-2026/01: Procedimento Operacional Padrão de Locação e Cobrança Guimarães",
        origem: "Guimarães Imóveis - Manual da Operação de Aluguéis e Garantias Locatícias (Tangará da Serra/MT)",
        visibilidade: "equipe" as const,
        paginas: [
          {
            numero: 1,
            texto:
              "Página 1 - Objeto e Vistoria Prévia: Todas as locações administradas pela Guimarães Imóveis em Tangará da Serra/MT passam obrigatoriamente por vistoria de entrada e saída com laudo digital georreferenciado, fotos de alta resolução, testes de continuidade elétrica, teste de pressão da rede hidráulica e leitura dos medidores de água (Samae) e energia (Energisa). A posse e entrega das chaves dependem da assinatura das partes e confirmação da garantia locatícia.",
          },
          {
            numero: 2,
            texto:
              "Página 2 - Garantias Locatícias Aceitas: São admitidas exclusivamente as seguintes modalidades de garantia: 1) Garantia Locatícia Digital (CredPago / CredAluga) com análise instantânea em cartão de crédito em até 12 parcelas; 2) Seguro Fiança Locatícia (Porto Seguro ou Tokio Marine) cobrindo aluguel, encargos condominiais, IPTU e danos ao imóvel; 3) Título de Capitalização de 3 a 6 meses de locação ou Caução Imobiliária com averbação na matrícula do imóvel no 1º Ofício de Tangará da Serra.",
          },
          {
            numero: 3,
            texto:
              "Página 3 - Régua de Comunicação e Cobrança Automatizada via WhatsApp WAHA: Envio de lembrete preventivo com chave Pix Copia e Cola 3 dias antes do vencimento (D-3) e 1 dia antes (D-1). No vencimento (D0), alerta de quitação. No dia seguinte ao vencimento (D+1), emissão automática de 2ª via com multa moratória de 2% e juros de 1% a.m. pro-rata die. No 5º dia de atraso, notificação amigável; no 15º dia de inadimplência, notificação premonitória extrajudicial e encaminhamento ao jurídico conforme Lei Federal nº 8.245/1991.",
          },
        ],
      },
      {
        chave: "22222222-2222-4222-8222-222222222202",
        titulo: "MFH-CORBAN-2026/02: Manual de Crédito Habitacional e Esteira de Correspondente Bancário Caixa",
        origem: "Correspondente Bancário Guimarães / Caixa Econômica Federal e Sistema Financeiro de Habitação (SFH)",
        visibilidade: "equipe" as const,
        paginas: [
          {
            numero: 1,
            texto:
              "Página 1 - Linhas e Condições de Crédito: Financiamento imobiliário residencial através do Programa Minha Casa Minha Vida (MCMV) faixas 1, 2 e 3 em Tangará da Serra/MT, com subsídio do FGTS de até R$ 55.000,00 e taxas nominais a partir de 4,25% a.a. Linhas SBPE (TR e IPCA) para imóveis de médio e alto padrão com financiamento de até 80% do valor de avaliação e amortização pelos sistemas SAC e Price em até 420 meses.",
          },
          {
            numero: 2,
            texto:
              "Página 2 - Dossiê Documental e Metodologia dos 5 Cs do Crédito: O dossiê de crédito habitacional exige a verificação dos 5 Cs: 1) Caráter (ausência de restrições em bureaus e histórico no SCR Bacen); 2) Capacidade (comprometimento de renda bruta familiar apurada em até no máximo 30%); 3) Capital (comprovação de recursos próprios para entrada e custos cartorários de ITBI e registro); 4) Colateral (laudo de avaliação técnica de engenharia e habite-se averbado); e 5) Condições (estabilidade profissional do proponente).",
          },
          {
            numero: 3,
            texto:
              "Página 3 - Alçada de Decisão e Mesa de Crédito com Segundo Voto Obrigatório: Propostas de crédito habitacional com valor de financiamento até R$ 350.000,00 e baixo risco podem ser deferidas por 1º voto do Analista de Crédito. Propostas acima de R$ 350.000,00, proponentes autônomos ou com renda mista, ou propostas com comprometimento de renda entre 25% e 30% exigem obrigatoriamente 2º voto colegiado independente do Supervisor de Crédito Imobiliário (alçada dupla), garantindo conformidade com a Resolução CMN 4.966.",
          },
        ],
      },
      {
        chave: "33333333-3333-4333-8333-333333333303",
        titulo: "DT-POSVENDA-2026/03: Diretrizes Técnicas de Pós-Venda e Garantias Estruturais - Construtora Ultra",
        origem: "Diretoria Técnica e de Engenharia - Construtora Ultra / NBR 15575 ABNT",
        visibilidade: "equipe" as const,
        paginas: [
          {
            numero: 1,
            texto:
              "Página 1 - Prazos e Níveis de Desempenho Construtivo (NBR 15575): Garantia de 5 anos para solidez e estabilidade estrutural da edificação (fundações, estacas, sapatas, lajes maciças ou protendidas, pilares, vigas de concreto armado e contenções); garantia de 3 anos para tubulações hidrossanitárias embutidas, reservatórios e impermeabilizações de lajes e baldrames; garantia de 1 ano para esquadrias metálicas, revestimentos cerâmicos, louças e metais sanitários.",
          },
          {
            numero: 2,
            texto:
              "Página 2 - Fluxo de Atendimento e Prazos do Pós-Venda: Solicitações de assistência técnica são abertas via WhatsApp oficial ou portal do cliente. O atendente inteligente Guimaraes gera número de protocolo único e encaminha ao setor de engenharia residente. Chamados emergenciais (infiltrações com risco estrutural ou falhas elétricas com risco de incêndio) possuem SLA de vistoria in loco em até 24 a 48 horas úteis. Manutenções corretivas rotineiras possuem vistoria agendada em até 5 dias úteis e execução de reparo em até 15 dias úteis.",
          },
        ],
      },
      {
        chave: "44444444-4444-4444-8444-444444444404",
        titulo: "CRECI-MT-RES-2026: Tabela Normativa de Honorários Profissionais e Intermediação Imobiliária",
        origem: "Conselho Regional de Corretores de Imóveis da 19ª Região (CRECI-MT)",
        visibilidade: "equipe" as const,
        paginas: [
          {
            numero: 1,
            texto:
              "Página 1 - Honorários na Compra e Venda de Imóveis: A comissão de corretagem para venda de imóveis urbanos residenciais e comerciais em Tangará da Serra e Mato Grosso é fixada em 5% a 6% sobre o valor global da alienação. Para imóveis rurais e fazendas agropecuárias, o percentual varia de 8% a 10%. Para loteamentos e empreendimentos com intermediação continuada, o honorário mínimo é de 6%. O pagamento da comissão é exigível na assinatura do instrumento de compra e venda com pagamento de sinal ou entrada.",
          },
          {
            numero: 2,
            texto:
              "Página 2 - Administração e Locação Imobiliária: Na intermediação de contratos de locação urbana, a remuneração devida pelo locador corresponde a 100% do primeiro aluguel avençado. Na taxa continuada de administração predial e gestão de recebíveis, a alíquota mensal é de 10% sobre o aluguel bruto efetivamente recebido. Em caso de parcerias imobiliárias entre corretores credenciados, a divisão da comissão será de 50% para a captação e 50% para a venda/locação.",
          },
        ],
      },
      {
        chave: "55555555-5555-4555-8555-555555555505",
        titulo: "POL-LGPD-2026/05: Política de Proteção de Dados, Governança LGPD e Resposta a Incidentes (Art. 48)",
        origem: "Comitê de Privacidade e DPO Guimarães Imóveis & Construtora Ultra",
        visibilidade: "equipe" as const,
        paginas: [
          {
            numero: 1,
            texto:
              "Página 1 - Tratamento de Dados Pessoais e Bases Legais Aplicadas: O tratamento de dados pessoais (CPF, RG, comprovantes de renda, certidões civis e registros imobiliários) fundamenta-se nas seguintes bases da LGPD: Execução de contrato e procedimentos preliminares (Art. 7º, V); Cumprimento de obrigação legal e regulatória junto ao COAF e RFB (Art. 7º, II); Proteção ao crédito em conformidade com o SFH e Bacen (Art. 7º, X); e Legítimo interesse do controlador para prevenção a fraudes em cadastros imobiliários (Art. 7º, IX).",
          },
          {
            numero: 2,
            texto:
              "Página 2 - Protocolo de Resposta a Incidentes de Segurança e Notificação ANPD (Artigo 48): Diante de qualquer incidente de segurança da informação (como falhas de autenticação 401, tentativas de scraping de dados ou acessos anômalos em rotas de mensageria), o time técnico ativará o isolamento imediato das rotas e conterá o tráfego via proxy interno (WAHA). Caso o incidente possa acarretar risco ou dano relevante aos titulares, o Encarregado (DPO) protocolará a Comunicação de Incidente de Segurança à ANPD e aos titulares em até 3 dias úteis, detalhando dados envolvidos, medidas tomadas e plano de mitigação.",
          },
        ],
      },
    ];

    for (const doc of docs) {
      try {
        const v = await this.registrar(escopo, "Diretoria Corporativa", doc);
        await this.aprovar(escopo, v.id, "Diretoria Corporativa");
      } catch {}
    }
  }
}
