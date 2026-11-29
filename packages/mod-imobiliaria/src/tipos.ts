import { z } from "zod";

/** Tipos de imóvel com o prefixo do código (CA2615, AP1032...). */
export const TIPOS_IMOVEL = {
  casa: { nome: "Casa", prefixo: "CA" },
  casa_condominio: { nome: "Casa em condomínio", prefixo: "CC" },
  sobrado: { nome: "Sobrado", prefixo: "SO" },
  apartamento: { nome: "Apartamento", prefixo: "AP" },
  kitnet: { nome: "Kitnet / conjugado", prefixo: "KI" },
  terreno: { nome: "Terreno", prefixo: "TE" },
  chacara: { nome: "Chácara", prefixo: "CH" },
  sitio: { nome: "Sítio", prefixo: "SI" },
  fazenda: { nome: "Fazenda / área de terra", prefixo: "FA" },
  sala_comercial: { nome: "Sala comercial", prefixo: "SA" },
  barracao: { nome: "Barracão", prefixo: "BA" },
  predio_comercial: { nome: "Prédio comercial", prefixo: "PR" },
  outro: { nome: "Outro", prefixo: "OU" },
} as const;

export type TipoImovel = keyof typeof TIPOS_IMOVEL;
export const tipoImovel = z.enum(Object.keys(TIPOS_IMOVEL) as [TipoImovel, ...TipoImovel[]]);

export const finalidade = z.enum(["venda", "aluguel"]);
export type Finalidade = z.infer<typeof finalidade>;

export const statusImovel = z.enum([
  "rascunho",
  "rascunho_ia",
  "publicado",
  "reservado",
  "vendido",
  "alugado",
  "inativo",
]);
export type StatusImovel = z.infer<typeof statusImovel>;

/** Status que aparecem no site (reservado aparece com selo, sem receber proposta). */
export const STATUS_VISIVEIS: readonly StatusImovel[] = ["publicado", "reservado"];

export const foto = z.object({
  url: z.string().url(),
  legenda: z.string().max(140).optional(),
  ordem: z.number().int().nonnegative(),
});
export type Foto = z.infer<typeof foto>;

export const analiseFotoAmbiente = z.enum([
  "fachada",
  "sala",
  "cozinha",
  "quarto",
  "banheiro",
  "area_externa",
  "planta",
  "outro",
]);
export type AnaliseFotoAmbiente = z.infer<typeof analiseFotoAmbiente>;

export const analiseFotoProblema = z.enum([
  "escura",
  "torta",
  "desfocada",
  "com_pessoa",
  "com_placa_ou_dado_pessoal",
  "baixa_resolucao",
  "duplicada",
]);
export type AnaliseFotoProblema = z.infer<typeof analiseFotoProblema>;

export const analiseFotoItem = z.object({
  id: z.string(),
  urlOriginal: z.string().optional(),
  urlMelhorada: z.string().optional(),
  url4x3: z.string().optional(),
  url16x9: z.string().optional(),
  nota: z.number().int().min(0).max(100),
  ambiente: analiseFotoAmbiente,
  problemas: z.array(analiseFotoProblema).default([]),
  sugestaoCapa: z.boolean().default(false),
  legenda: z.string().max(120),
  melhoriasAplicadas: z.array(z.string()).default([]),
});
export type AnaliseFotoItem = z.infer<typeof analiseFotoItem>;

export const analiseFotosImovel = z.object({
  modelo: z.string(),
  versao: z.string(),
  em: z.string(),
  fotoCapaSugeridaId: z.string().nullable().optional(),
  /** Capa aceita pelo corretor na tela do Fotógrafo (a sugestão do modelo não vira capa sozinha). */
  fotoCapaAceitaId: z.string().nullable().optional(),
  capaAceitaPor: z.string().optional(),
  capaAceitaEm: z.string().optional(),
  fotos: z.array(analiseFotoItem),
});
export type AnaliseFotosImovel = z.infer<typeof analiseFotosImovel>;

/** Somente URLs de mídia navegáveis; não aceita protocolos executáveis ou credenciais. */
const urlMidia = z
  .string()
  .max(2000)
  .refine((v) => {
    try {
      const u = new URL(v, "https://midia.local");
      return (
        !u.username &&
        !u.password &&
        (v.startsWith("/api/imoveis-midia/") ||
          v.startsWith("/videos/") ||
          v.startsWith("/api/estudio/") ||
          (u.protocol === "https:" && !v.startsWith("/")))
      );
    } catch {
      return false;
    }
  }, "Informe um endereço HTTPS de vídeo ou um arquivo enviado pelo sistema.");
export const videoImovel = z.object({
  url: urlMidia,
  titulo: z.string().trim().min(2).max(120),
  descricao: z.string().trim().max(1500).default(""),
  categoria: z
    .enum(["visita_completa", "ambientes", "fachada", "drone", "entorno", "outro"])
    .default("visita_completa"),
  ordem: z.number().int().nonnegative(),
});
export const fichaDetalhada = z.object({
  condicao: z.enum(["novo", "usado", "em_construcao", "na_planta"]).optional(),
  conservacao: z.enum(["excelente", "boa", "requer_reforma"]).optional(),
  anoConstrucao: z.number().int().min(1800).max(2200).optional(),
  andar: z.number().int().min(-5).max(200).optional(),
  elevador: z.boolean().optional(),
  acessibilidade: z.enum(["sim", "parcial", "nao"]).optional(),
  mobiliado: z.enum(["sim", "parcial", "nao"]).optional(),
  orientacaoSolar: z.enum(["norte", "sul", "leste", "oeste", "nordeste", "noroeste", "sudeste", "sudoeste"]).optional(),
  ambientes: z
    .array(
      z.object({
        nome: z.string().trim().min(2).max(80),
        area: z.number().positive().max(100000).optional(),
        descricao: z.string().trim().max(500).default(""),
      }),
    )
    .max(40)
    .default([]),
});

/** Dados editáveis do imóvel (o que o painel envia). */
export const dadosImovel = z.object({
  tipo: tipoImovel,
  finalidades: z.array(finalidade).min(1),
  titulo: z.string().min(5).max(120),
  descricao: z.string().max(6000).default(""),
  bairro: z.string().min(2).max(80),
  cidade: z.string().min(2).max(80),
  uf: z.string().length(2),
  nomeCondominio: z.string().max(80).optional(),
  /** Endereço completo: só para a equipe, nunca vai ao site nem aos portais. */
  enderecoPrivado: z.string().max(200).optional(),
  /** Coordenada aproximada (centro do bairro ou quadra), para o mapa do site. */
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  precoVenda: z.number().nonnegative().optional(),
  precoAluguel: z.number().nonnegative().optional(),
  valorCondominio: z.number().nonnegative().optional(),
  iptuAnual: z.number().nonnegative().optional(),
  quartos: z.number().int().min(0).max(50).default(0),
  suites: z.number().int().min(0).max(50).default(0),
  banheiros: z.number().int().min(0).max(50).default(0),
  vagas: z.number().int().min(0).max(100).default(0),
  areaConstruida: z.number().nonnegative().optional(),
  areaTerreno: z.number().nonnegative().optional(),
  caracteristicas: z.array(z.string().min(2).max(60)).max(60).default([]),
  fotos: z.array(foto).max(60).default([]),
  /** Link legado preservado; novos cadastros podem ter vários vídeos. */
  videoUrl: urlMidia.optional(),
  videos: z.array(videoImovel).max(20).optional(),
  fichaDetalhada: fichaDetalhada.optional(),
  tourUrl: z.union([z.string().url(), urlMidia]).optional(),
  destaque: z.boolean().default(false),
  aceitaFinanciamento: z.boolean().default(false),
  aceitaPermuta: z.boolean().default(false),
  /** Faixa do Minha Casa, Minha Vida, quando o imóvel se enquadra. */
  mcmv: z.boolean().default(false),
  proprietarioPessoaId: z.string().uuid().optional(),
  corretorId: z.string().optional(),
  /** Data original de entrada na carteira (ex: importação Widesys ou contrato anterior). */
  dataCaptacaoOriginal: z.string().optional(),
  mostrarEndereco: z.boolean().optional(),
  logradouro: z.string().optional(),
  numero: z.string().optional(),
  cep: z.string().optional(),
  /** Dossiê unificado com dados de proprietários, cônjuge, documentos pessoais e certidões do imóvel. */
  dossieProprietarios: z.record(z.string(), z.unknown()).optional(),
  analiseFotos: analiseFotosImovel.optional(),
  embedding: z.array(z.number()).optional(),
  embeddingVersao: z.string().optional(),
});
export type DadosImovel = z.infer<typeof dadosImovel>;

export interface Imovel extends DadosImovel {
  id: string;
  tenantId: string;
  empresaId: string;
  codigo: string;
  slug: string;
  status: StatusImovel;
  visualizacoes: number;
  criadoEm: Date;
  atualizadoEm: Date;
  publicadoEm: Date | null;
}

/** O que o site e os portais podem ver. */
export type ImovelPublico = Omit<
  Imovel,
  "tenantId" | "enderecoPrivado" | "proprietarioPessoaId" | "corretorId" | "visualizacoes"
>;

export const filtrosBusca = z.object({
  finalidade: finalidade.optional(),
  tipos: z.array(tipoImovel).optional(),
  bairros: z.array(z.string()).optional(),
  cidade: z.string().optional(),
  precoMin: z.number().nonnegative().optional(),
  precoMax: z.number().nonnegative().optional(),
  quartosMin: z.number().int().nonnegative().optional(),
  suitesMin: z.number().int().nonnegative().optional(),
  vagasMin: z.number().int().nonnegative().optional(),
  areaMin: z.number().nonnegative().optional(),
  aceitaFinanciamento: z.boolean().optional(),
  mcmv: z.boolean().optional(),
  /** Código, bairro, condomínio ou palavras do título. */
  /** Itens obrigatórios: piscina, energia solar, mobiliado... */
  caracteristicas: z.array(z.string().max(60)).max(10).optional(),
  texto: z.string().max(120).optional(),
  ordem: z.enum(["relevancia", "menor_preco", "maior_preco", "recentes", "maior_area"]).default("relevancia"),
  pagina: z.number().int().min(1).default(1),
  porPagina: z.number().int().min(1).max(48).default(12),
});
export type FiltrosBusca = z.input<typeof filtrosBusca>;

export const tipoLead = z.enum(["interesse", "visita", "proposta", "encomenda", "anunciar", "contato", "simulacao"]);
export type TipoLead = z.infer<typeof tipoLead>;

export const statusLead = z.enum(["novo", "em_atendimento", "visita_agendada", "proposta", "ganho", "perdido"]);
export type StatusLead = z.infer<typeof statusLead>;

export interface AgendamentoVisita {
  inicio: string;
  fim: string;
  responsavelId: string;
  confirmacao: "equipe";
  registradoPor: string;
  registradoEm: string;
}

export interface Lead {
  id: string;
  protocolo: string;
  tenantId: string;
  empresaId: string;
  tipo: TipoLead;
  status: StatusLead;
  imovelId: string | null;
  imovelCodigo: string | null;
  nome: string;
  telefone: string;
  email: string | null;
  mensagem: string | null;
  /** Visita: data preferida (AAAA-MM-DD) e período. */
  visita: { data: string; periodo: "manha" | "tarde" | "noite"; agendamento?: AgendamentoVisita } | null;
  /** Proposta: valor oferecido e forma de pagamento. */
  proposta: { valor: number; forma: "a_vista" | "financiamento" | "permuta" | "outro" } | null;
  /** Imóvel sob encomenda: o perfil procurado. */
  encomenda: FiltrosBusca | null;
  /** Quem quer anunciar: resumo do imóvel oferecido. */
  anuncio: { tipo: TipoImovel; finalidade: Finalidade; bairro: string; valorPretendido?: number } | null;
  /** Aceitou ser contatado sobre este pedido (obrigatório). */
  consentimentoContato: true;
  /** Aceitou receber ofertas das outras empresas do grupo (opcional, LGPD). */
  consentimentoGrupo: boolean;
  origem: "site" | "whatsapp" | "portal" | "painel" | "parceria";
  utm: Record<string, string> | null;
  responsavelId: string | null;
  observacoesInternas: string | null;
  primeiraRespostaEm?: Date | string | null;
  proximaAcao?: { id: string; descricao: string; prazo: Date; concluidaEm: Date | null } | null;
  criadoEm: Date;
  atualizadoEm: Date;
}

/** Configuração do site de cada imobiliária (marca, contatos, domínios). */
export interface SiteImobiliaria {
  chave: string;
  hosts: string[];
  tenantId: string;
  empresaId: string;
  marca: {
    nome: string;
    nomeCurto: string;
    creci: string;
    slogan: string;
    logoUrl: string | null;
    /** Versão para fundo escuro (rodapé, painel). */
    logoClaroUrl?: string | null;
    cores: { primaria: string; primariaEscura: string; grafite: string; fundo: string; destaque: string };
  };
  contatos: {
    telefoneFixo: string | null;
    whatsappVendas: string | null;
    whatsappLocacao: string | null;
    whatsappPlantao: string | null;
    email: string | null;
    endereco: string;
    cidade: string;
    uf: string;
    mapaUrl: string | null;
    instagram: string | null;
    facebook: string | null;
    horario: string | null;
  };
  financiamento: { taxaReferenciaAnual: number; prazoMaximoMeses: number; entradaMinimaPct: number };
  institucional: { quemSomos: string; diferenciais: string[] };
  /** Senha da URL do feed para os portais (ZAP, Viva Real, OLX). */
  tokenFeed: string | null;
  urlPublica: string;
}

/** Visão pública da configuração (sem token e sem ids internos). */
export type SitePublico = Omit<SiteImobiliaria, "tenantId" | "empresaId" | "tokenFeed" | "hosts">;
