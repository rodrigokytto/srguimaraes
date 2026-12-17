/**
 * Regras puras das funções exclusivas da Imobiliária (segunda leva):
 * - E1 dossiê de due diligence do imóvel: checklist de certidões com validade, semáforo de risco e relatório
 *   com SHA-256 do conteúdo;
 * - E6 "Guimarães, vida nova" (pós-chave): checklist de mudança, lembretes de manutenção com datas calculadas
 *   a partir da entrega e decisão de envio pelo limite de contato do grupo.
 * Sem acesso a banco nem rede: tudo testável à parte.
 */
import { createHash } from "node:crypto";
import { POLITICA_PADRAO, respeitaLimiteContato } from "@plataforma/mod-crm";

const DIA = 86_400_000;

// ============================================================================ E1 — dossiê

export const TIPOS_CERTIDAO = [
  "federal",
  "estadual",
  "trabalhista_cndt",
  "protestos",
  "municipal_iptu",
  "acoes_civeis",
] as const;
export type TipoCertidao = (typeof TIPOS_CERTIDAO)[number];
export const ROTULO_CERTIDAO: Record<TipoCertidao, string> = {
  federal: "Certidão federal (Receita/PGFN)",
  estadual: "Certidão estadual (SEFAZ-MT)",
  trabalhista_cndt: "Certidão trabalhista (CNDT)",
  protestos: "Certidão de protestos",
  municipal_iptu: "Certidão municipal / IPTU",
  acoes_civeis: "Certidão de ações cíveis",
};

export const TIPOS_ONUS = [
  "hipoteca",
  "alienacao_fiduciaria",
  "penhora",
  "usufruto",
  "indisponibilidade",
  "clausula",
  "outro",
] as const;
export type TipoOnus = (typeof TIPOS_ONUS)[number];

export type Origem = "manual" | "leitor";

export interface Onus {
  tipo: TipoOnus;
  descricao: string;
  /** Ônus ainda averbado/registrado na matrícula (sem cancelamento). */
  ativo: boolean;
  /** Para alienação fiduciária/hipoteca: dívida quitada (termo de quitação apresentado), aguardando baixa. */
  quitado: boolean;
}

/** Nome e CPF de proprietário NÃO entram no dossiê: só se o proprietário confere com quem está vendendo. */
export interface DadosMatricula {
  numero: string | null;
  cartorio: string | null;
  areaM2: number | null;
  onus: Onus[];
  proprietarioConfere: boolean | null;
  origem: Origem;
  atualizadoEm: string;
}

export interface Certidao {
  tipo: TipoCertidao;
  /** AAAA-MM-DD. */
  validaAte: string | null;
  resultado: "negativa" | "positiva" | "positiva_efeito_negativa" | null;
  origem: Origem;
  atualizadoEm: string;
}

export type SituacaoValidade = "pendente" | "vencida" | "vence_em_breve" | "ok";
export const DIAS_ALERTA_VENCIMENTO = 15;

const inicioDoDia = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());

/** Dias até a validade (0 = vence hoje, negativo = vencida). */
export function diasAteValidade(validaAte: string, agora: Date): number {
  const [a, m, d] = validaAte.split("-").map(Number) as [number, number, number];
  return Math.round((Date.UTC(a, m - 1, d) - inicioDoDia(agora)) / DIA);
}

export function situacaoValidade(validaAte: string | null, agora: Date): SituacaoValidade {
  if (!validaAte || !/^\d{4}-\d{2}-\d{2}$/.test(validaAte)) return "pendente";
  const dias = diasAteValidade(validaAte, agora);
  if (dias < 0) return "vencida";
  if (dias <= DIAS_ALERTA_VENCIMENTO) return "vence_em_breve";
  return "ok";
}

export interface ItemChecklistCertidao {
  tipo: TipoCertidao;
  rotulo: string;
  situacao: SituacaoValidade;
  validaAte: string | null;
  diasRestantes: number | null;
  resultado: Certidao["resultado"];
  origem: Origem | null;
}

export function checklistCertidoes(
  certidoes: Partial<Record<TipoCertidao, Certidao>>,
  agora: Date,
): ItemChecklistCertidao[] {
  return TIPOS_CERTIDAO.map((tipo) => {
    const c = certidoes[tipo];
    const situacao = situacaoValidade(c?.validaAte ?? null, agora);
    return {
      tipo,
      rotulo: ROTULO_CERTIDAO[tipo],
      situacao,
      validaAte: c?.validaAte ?? null,
      diasRestantes: c?.validaAte && situacao !== "pendente" ? diasAteValidade(c.validaAte, agora) : null,
      resultado: c?.resultado ?? null,
      origem: c?.origem ?? null,
    };
  });
}

export type CorSemaforo = "verde" | "amarelo" | "vermelho";
const ROTULO_ONUS: Record<TipoOnus, string> = {
  hipoteca: "hipoteca",
  alienacao_fiduciaria: "alienação fiduciária",
  penhora: "penhora",
  usufruto: "usufruto",
  indisponibilidade: "indisponibilidade de bens",
  clausula: "cláusula restritiva",
  outro: "ônus",
};

/** Ônus que impedem a venda enquanto ativos: penhora, indisponibilidade e alienação fiduciária sem quitação. */
export function onusImpeditivo(o: Onus): boolean {
  if (!o.ativo) return false;
  if (o.tipo === "penhora" || o.tipo === "indisponibilidade") return true;
  return o.tipo === "alienacao_fiduciaria" && !o.quitado;
}

export function semaforoDossie(
  matricula: DadosMatricula | null,
  certidoes: Partial<Record<TipoCertidao, Certidao>>,
  agora: Date,
): { cor: CorSemaforo; motivos: string[] } {
  const vermelhos: string[] = [];
  const amarelos: string[] = [];
  if (!matricula?.numero) amarelos.push("Matrícula não registrada no dossiê.");
  for (const o of matricula?.onus ?? []) {
    if (onusImpeditivo(o))
      vermelhos.push(`Ônus impeditivo ativo: ${ROTULO_ONUS[o.tipo]}${o.descricao ? ` (${o.descricao})` : ""}.`);
    else if (o.ativo)
      amarelos.push(`Ônus ativo na matrícula: ${ROTULO_ONUS[o.tipo]}${o.quitado ? " quitado, aguardando baixa" : ""}.`);
  }
  if (matricula && matricula.proprietarioConfere === false)
    amarelos.push("Proprietário da matrícula não confere com o vendedor.");
  else if (matricula?.numero && matricula.proprietarioConfere === null)
    amarelos.push("Conferência do proprietário na matrícula pendente.");
  for (const item of checklistCertidoes(certidoes, agora)) {
    if (item.situacao === "pendente") amarelos.push(`${item.rotulo}: pendente.`);
    else if (item.situacao === "vencida") amarelos.push(`${item.rotulo}: vencida.`);
    else if (item.situacao === "vence_em_breve")
      amarelos.push(`${item.rotulo}: vence em ${item.diasRestantes} dia(s).`);
    if (item.resultado === "positiva") amarelos.push(`${item.rotulo}: positiva, analisar.`);
  }
  if (vermelhos.length) return { cor: "vermelho", motivos: [...vermelhos, ...amarelos] };
  if (amarelos.length) return { cor: "amarelo", motivos: amarelos };
  return { cor: "verde", motivos: ["Sem ônus ativos e todas as certidões válidas."] };
}

/** JSON com chaves ordenadas: o mesmo conteúdo dá sempre o mesmo SHA-256. */
export function jsonCanonico(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(jsonCanonico).join(",")}]`;
  if (v && typeof v === "object")
    return `{${Object.keys(v as Record<string, unknown>)
      .filter((k) => (v as Record<string, unknown>)[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${jsonCanonico((v as Record<string, unknown>)[k])}`)
      .join(",")}}`;
  return JSON.stringify(v ?? null);
}
export const sha256 = (dados: string | Uint8Array) => createHash("sha256").update(dados).digest("hex");

export interface DocumentoDossie {
  id: string;
  categoria: "matricula" | "certidao";
  tipoCertidao: TipoCertidao | null;
  nomeArquivo: string;
  mime: string;
  bytes: number;
  sha256: string;
  /** Onde o arquivo ficou: no armazenamento de documentos ou só os metadados (sem o conteúdo). */
  guardado: "cloud_storage" | "memoria" | "somente_metadados";
  enviadoPor: string;
  enviadoEm: string;
}

export interface ConteudoRelatorio {
  imovel: { codigo: string; titulo: string; bairro: string; cidade: string };
  dataReferencia: string;
  semaforo: { cor: CorSemaforo; motivos: string[] };
  matricula: Omit<DadosMatricula, "atualizadoEm"> | null;
  certidoes: ItemChecklistCertidao[];
  documentos: {
    categoria: string;
    tipoCertidao: string | null;
    nomeArquivo: string;
    sha256: string;
    enviadoEm: string;
  }[];
}

export function conteudoRelatorio(
  imovel: { codigo: string; titulo: string; bairro: string; cidade: string },
  matricula: DadosMatricula | null,
  certidoes: Partial<Record<TipoCertidao, Certidao>>,
  documentos: DocumentoDossie[],
  agora: Date,
): ConteudoRelatorio {
  const { atualizadoEm: _a, ...mat } = matricula ?? ({} as DadosMatricula);
  return {
    imovel: { codigo: imovel.codigo, titulo: imovel.titulo, bairro: imovel.bairro, cidade: imovel.cidade },
    dataReferencia: new Date(inicioDoDia(agora)).toISOString().slice(0, 10),
    semaforo: semaforoDossie(matricula, certidoes, agora),
    matricula: matricula ? mat : null,
    certidoes: checklistCertidoes(certidoes, agora),
    documentos: documentos.map((d) => ({
      categoria: d.categoria,
      tipoCertidao: d.tipoCertidao,
      nomeArquivo: d.nomeArquivo,
      sha256: d.sha256,
      enviadoEm: d.enviadoEm,
    })),
  };
}

const esc = (s: unknown) =>
  String(s ?? "—").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
  );
const ROTULO_SITUACAO: Record<SituacaoValidade, string> = {
  pendente: "pendente",
  vencida: "vencida",
  vence_em_breve: "vence em breve",
  ok: "válida",
};

/** HTML simples, imprimível, sem script nem recurso externo. */
export function htmlRelatorio(c: ConteudoRelatorio, hash: string, geradoEm: string, versao: number): string {
  const cor = { verde: "#166534", amarelo: "#a16207", vermelho: "#b91c1c" }[c.semaforo.cor];
  const m = c.matricula;
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Dossiê ${esc(c.imovel.codigo)} v${versao}</title>
<style>body{font-family:system-ui,sans-serif;max-width:800px;margin:24px auto;color:#0f172a}table{border-collapse:collapse;width:100%}td,th{border:1px solid #cbd5e1;padding:4px 6px;text-align:left}small{color:#475569}</style></head><body>
<h1>Dossiê de due diligence — ${esc(c.imovel.codigo)}</h1>
<p>${esc(c.imovel.titulo)} · ${esc(c.imovel.bairro)} · ${esc(c.imovel.cidade)}</p>
<p>Data de referência: ${esc(c.dataReferencia)} · Versão ${versao} · Gerado em ${esc(geradoEm)}</p>
<h2 style="color:${cor}">Semáforo: ${esc(c.semaforo.cor.toUpperCase())}</h2>
<ul>${c.semaforo.motivos.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
<h2>Matrícula</h2>
${
  m
    ? `<p>Número ${esc(m.numero)} · ${esc(m.cartorio)} · Área ${m.areaM2 ? `${esc(m.areaM2)} m²` : "—"} · Proprietário confere: ${
        m.proprietarioConfere === null ? "não conferido" : m.proprietarioConfere ? "sim" : "não"
      } · Origem dos dados: ${m.origem === "leitor" ? "leitura assistida (revisar)" : "preenchimento manual"}</p>
<table><tr><th>Ônus</th><th>Descrição</th><th>Ativo</th><th>Quitado</th></tr>${
        m.onus.length
          ? m.onus
              .map(
                (o) =>
                  `<tr><td>${esc(ROTULO_ONUS[o.tipo])}</td><td>${esc(o.descricao || "—")}</td><td>${o.ativo ? "sim" : "não"}</td><td>${o.quitado ? "sim" : "não"}</td></tr>`,
              )
              .join("")
          : `<tr><td colspan="4">Nenhum ônus registrado no dossiê.</td></tr>`
      }</table>`
    : "<p>Matrícula não registrada.</p>"
}
<h2>Certidões do vendedor</h2>
<table><tr><th>Certidão</th><th>Validade</th><th>Situação</th><th>Resultado</th></tr>${c.certidoes
    .map(
      (x) =>
        `<tr><td>${esc(x.rotulo)}</td><td>${esc(x.validaAte ?? "—")}</td><td>${esc(ROTULO_SITUACAO[x.situacao])}</td><td>${esc(x.resultado?.replace(/_/g, " ") ?? "—")}</td></tr>`,
    )
    .join("")}</table>
<h2>Documentos</h2>
<table><tr><th>Documento</th><th>Arquivo</th><th>SHA-256</th></tr>${
    c.documentos.length
      ? c.documentos
          .map(
            (d) =>
              `<tr><td>${esc(d.categoria === "matricula" ? "Matrícula" : (ROTULO_CERTIDAO[d.tipoCertidao as TipoCertidao] ?? "Certidão"))}</td><td>${esc(d.nomeArquivo)}</td><td><small>${esc(d.sha256)}</small></td></tr>`,
          )
          .join("")
      : `<tr><td colspan="3">Nenhum arquivo enviado.</td></tr>`
  }</table>
<p><small>SHA-256 do conteúdo deste relatório: ${esc(hash)}</small></p>
<p><small>Relatório de apoio à análise; não substitui a análise jurídica nem as certidões originais.</small></p>
</body></html>`;
}

// ------------------------------------------------------------ leitura assistida (resposta do leitor → campos)

/** Instrução enviada ao leitor de documentos. Pede só o que o dossiê usa: nada de nome ou CPF. */
export const INSTRUCAO_LEITURA_MATRICULA =
  'Leia esta matrícula de imóvel e responda SOMENTE com JSON no formato {"numero":string|null,"cartorio":string|null,"areaM2":number|null,"onus":[{"tipo":"hipoteca"|"alienacao_fiduciaria"|"penhora"|"usufruto"|"indisponibilidade"|"clausula"|"outro","descricao":string,"ativo":boolean,"quitado":boolean}]}. Considere ativo o ônus registrado sem averbação de cancelamento. Não inclua nomes, CPF, CNPJ nem endereço de pessoas. Use null quando não estiver no documento; não invente.';
export const INSTRUCAO_LEITURA_CERTIDAO =
  'Leia esta certidão e responda SOMENTE com JSON no formato {"tipo":"federal"|"estadual"|"trabalhista_cndt"|"protestos"|"municipal_iptu"|"acoes_civeis"|null,"validaAte":"AAAA-MM-DD"|null,"resultado":"negativa"|"positiva"|"positiva_efeito_negativa"|null}. Não inclua nomes, CPF nem CNPJ. Use null quando não estiver no documento; não invente.';

function extrairJson(texto: string): Record<string, unknown> | null {
  const ini = texto.indexOf("{");
  const fim = texto.lastIndexOf("}");
  if (ini < 0 || fim <= ini) return null;
  try {
    const v = JSON.parse(texto.slice(ini, fim + 1));
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
const textoCurto = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

export function interpretarLeituraMatricula(
  texto: string,
): Pick<DadosMatricula, "numero" | "cartorio" | "areaM2" | "onus"> | null {
  const j = extrairJson(texto);
  if (!j) return null;
  const area = typeof j.areaM2 === "number" && j.areaM2 > 0 && j.areaM2 < 100_000_000 ? j.areaM2 : null;
  const onus = Array.isArray(j.onus)
    ? j.onus
        .filter((o): o is Record<string, unknown> => !!o && typeof o === "object")
        .slice(0, 30)
        .map((o) => ({
          tipo: (TIPOS_ONUS as readonly string[]).includes(String(o.tipo)) ? (o.tipo as TipoOnus) : "outro",
          descricao: textoCurto(o.descricao, 300) ?? "",
          ativo: o.ativo !== false,
          quitado: o.quitado === true,
        }))
    : [];
  return { numero: textoCurto(j.numero, 40), cartorio: textoCurto(j.cartorio, 160), areaM2: area, onus };
}

export function interpretarLeituraCertidao(
  texto: string,
): { tipo: TipoCertidao | null; validaAte: string | null; resultado: Certidao["resultado"] } | null {
  const j = extrairJson(texto);
  if (!j) return null;
  const tipo = (TIPOS_CERTIDAO as readonly string[]).includes(String(j.tipo)) ? (j.tipo as TipoCertidao) : null;
  const validaAte = typeof j.validaAte === "string" && /^\d{4}-\d{2}-\d{2}$/.test(j.validaAte) ? j.validaAte : null;
  const resultado = ["negativa", "positiva", "positiva_efeito_negativa"].includes(String(j.resultado))
    ? (j.resultado as Certidao["resultado"])
    : null;
  return { tipo, validaAte, resultado };
}

// ============================================================================ E6 — pós-chave

export interface ItemMudanca {
  id: string;
  grupo: "concessionaria" | "vistoria" | "documentos";
  titulo: string;
  instrucao: string;
  /** Prazo sugerido pela imobiliária (AAAA-MM-DD), não prazo legal. */
  prazoSugerido: string | null;
  link: string | null;
  feito: boolean;
  feitoEm: string | null;
}

export interface LembreteManutencao {
  id: string;
  titulo: string;
  texto: string;
  /** AAAA-MM-DD calculada a partir da entrega das chaves. */
  data: string;
  /** Categoria da Resolve que atende este cuidado (para a oferta, se houver consentimento). */
  categoriaResolve: string;
}

const dataMais = (base: string, dias: number) => {
  const [a, m, d] = base.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(a, m - 1, d) + dias * DIA).toISOString().slice(0, 10);
};

/**
 * Checklist da mudança. Textos genéricos: nada de telefone ou protocolo de concessionária — o cliente é orientado
 * a usar os canais oficiais (site/aplicativo/agência) de cada uma.
 */
export function montarChecklistMudanca(entrada: {
  entregaEm: string;
  tipoNegocio: "venda" | "locacao";
  vistoriaLink: string | null;
}): ItemMudanca[] {
  const base = { feito: false, feitoEm: null, link: null };
  const itens: ItemMudanca[] = [
    {
      ...base,
      id: "leitura-medidores",
      grupo: "concessionaria",
      titulo: "Anotar a leitura dos medidores de energia e água",
      instrucao:
        "No dia da entrega das chaves, fotografe os medidores de energia e de água com a leitura visível. A foto ajuda a separar o consumo anterior do seu.",
      prazoSugerido: entrada.entregaEm,
    },
    {
      ...base,
      id: "energia-energisa",
      grupo: "concessionaria",
      titulo: "Transferir a conta de energia (Energisa Mato Grosso)",
      instrucao:
        "Peça a troca de titularidade da unidade consumidora pelos canais oficiais da Energisa Mato Grosso (site, aplicativo ou agência de atendimento). Tenha em mãos seu documento de identificação, o contrato de compra ou de locação e a leitura do medidor. Confira no canal oficial os documentos e prazos exigidos.",
      prazoSugerido: dataMais(entrada.entregaEm, 7),
    },
    {
      ...base,
      id: "agua-samae",
      grupo: "concessionaria",
      titulo: "Transferir a conta de água (SAMAE de Tangará da Serra)",
      instrucao:
        "Peça a troca de titularidade da ligação de água pelos canais oficiais do SAMAE de Tangará da Serra (site ou atendimento presencial). Leve documento de identificação, o contrato de compra ou de locação e a leitura do hidrômetro. Confira no canal oficial os documentos e prazos exigidos.",
      prazoSugerido: dataMais(entrada.entregaEm, 7),
    },
  ];
  if (entrada.vistoriaLink)
    itens.push({
      ...base,
      id: "vistoria-entrada",
      grupo: "vistoria",
      titulo: "Conferir a vistoria de entrada",
      instrucao:
        "Abra o laudo de vistoria de entrada, confira fotos e descrições e avise a imobiliária sobre qualquer divergência dentro do prazo combinado no contrato.",
      prazoSugerido: dataMais(entrada.entregaEm, entrada.tipoNegocio === "locacao" ? 7 : 15),
      link: entrada.vistoriaLink,
    });
  if (entrada.tipoNegocio === "venda")
    itens.push({
      ...base,
      id: "registro-escritura",
      grupo: "documentos",
      titulo: "Registrar a escritura na matrícula do imóvel",
      instrucao:
        "A propriedade só passa para o seu nome com o registro da escritura (ou do contrato de financiamento) no Cartório de Registro de Imóveis. Confirme com a imobiliária ou com o banco se o registro já foi pedido e guarde a matrícula atualizada.",
      prazoSugerido: dataMais(entrada.entregaEm, 30),
    });
  else
    itens.push({
      ...base,
      id: "guardar-contrato",
      grupo: "documentos",
      titulo: "Guardar contrato de locação e laudo de vistoria",
      instrucao:
        "Guarde o contrato e o laudo de vistoria: eles são a referência na devolução do imóvel. Combine com a imobiliária como avisar sobre reparos.",
      prazoSugerido: dataMais(entrada.entregaEm, 7),
    });
  return itens;
}

/** Cuidados preventivos comuns, com datas a partir da entrega das chaves. */
const CUIDADOS: { id: string; dias: number; titulo: string; texto: string; categoriaResolve: string }[] = [
  {
    id: "hidraulica-30",
    dias: 30,
    titulo: "Conferir vazamentos e ralos",
    texto: "Verifique torneiras, sifões, registros e ralos; vazamento pequeno vira conta de água alta e infiltração.",
    categoriaResolve: "Hidráulica",
  },
  {
    id: "ar-90",
    dias: 90,
    titulo: "Limpar filtros do ar-condicionado",
    texto:
      "Filtros limpos reduzem o consumo de energia e melhoram o ar. Em uso contínuo, a limpeza costuma ser trimestral.",
    categoriaResolve: "Climatização",
  },
  {
    id: "caixa-agua-180",
    dias: 180,
    titulo: "Limpar a caixa d'água",
    texto: "A limpeza e a desinfecção da caixa d'água são recomendadas a cada seis meses.",
    categoriaResolve: "Hidráulica",
  },
  {
    id: "calhas-180",
    dias: 180,
    titulo: "Limpar calhas e conferir o telhado",
    texto: "Antes do período de chuvas, retire folhas das calhas e confira telhas quebradas ou deslocadas.",
    categoriaResolve: "Telhado",
  },
  {
    id: "eletrica-365",
    dias: 365,
    titulo: "Revisar a parte elétrica",
    texto: "Uma revisão anual do quadro de distribuição, tomadas e disjuntores evita sobrecarga e curto-circuito.",
    categoriaResolve: "Elétrica",
  },
];

export function lembretesManutencao(entregaEm: string): LembreteManutencao[] {
  return CUIDADOS.map((c) => ({
    id: c.id,
    titulo: c.titulo,
    texto: c.texto,
    data: dataMais(entregaEm, c.dias),
    categoriaResolve: c.categoriaResolve,
  }));
}

/**
 * O lembrete é contato ativo: vale o limite do grupo (4 em 30 dias, 48 h entre contatos), pela regra única
 * do CRM. `historico` são as datas dos contatos ativos já feitos com esta pessoa em todo o grupo.
 */
export function decidirEnvioLembrete(historico: Date[], agora: Date) {
  const pessoa = "cliente";
  return respeitaLimiteContato(
    historico.map((ocorridaEm) => ({ pessoaId: pessoa, empresaId: "grupo", ocorridaEm })),
    pessoa,
    agora,
    POLITICA_PADRAO,
  );
}

/** Oferta da Resolve só com consentimento de compartilhamento no grupo; sem a informação, não oferece. */
export function podeOferecerResolve(consentimentoGrupo: boolean | null | undefined): boolean {
  return consentimentoGrupo === true;
}
