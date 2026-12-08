/**
 * Regras puras da operação da Imobiliária (roleta, roteiro, rateio, régua de locação, DIMOB e vistoria).
 * Nada aqui acessa banco, rede ou relógio: quem chama passa os dados e o instante. Assim cada regra é
 * testada isoladamente e as rotas (imobiliaria-operacao.ts) só cuidam de sessão, tenant e persistência.
 */
import { createHash } from "node:crypto";

// ---------------------------------------------------------------------------------------------------------------
// Roleta de leads
// ---------------------------------------------------------------------------------------------------------------

export type StatusCorretorRoleta = "online" | "em_visita" | "ocupado" | "pausa";
export type TipoDistribuicao = "round_robin" | "menor_carga" | "especialidade";

export interface RegrasRoleta {
  tipoDistribuicao: TipoDistribuicao;
  /** Prazo para o corretor aceitar/responder antes do transbordo. */
  slaPrimeiraRespostaMinutos: number;
  autoTransbordoAtivo: boolean;
  /** Avisar o corretor por notificação no aparelho (Web Push). */
  notificarCorretor: boolean;
}

export const REGRAS_ROLETA_PADRAO: RegrasRoleta = {
  tipoDistribuicao: "round_robin",
  slaPrimeiraRespostaMinutos: 5,
  autoTransbordoAtivo: true,
  notificarCorretor: true,
};

/** Configuração de cada corretor na roleta. O corretor é sempre um usuário real da plataforma. */
export interface CorretorNaRoleta {
  usuarioId: string;
  nome: string;
  participa: boolean;
  status: StatusCorretorRoleta;
  /** Bairros ou tipos em que o corretor é especialista (comparação sem acento e sem caixa). */
  especialidades: string[];
  /** Máximo de leads em atendimento ao mesmo tempo (0 = sem limite). */
  limiteAtivos: number;
}

export interface LeadParaDistribuir {
  bairro?: string | null;
  tipoImovel?: string | null;
}

export interface EscolhaRoleta {
  usuarioId: string;
  motivo: string;
}

const normalizar = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/**
 * Escolhe o corretor para um lead. Só entra quem participa, está online e não estourou o limite.
 * - round_robin: o próximo depois do último atribuído (ordem estável por nome e id);
 * - menor_carga: quem tem menos leads em atendimento (empate: round robin);
 * - especialidade: entre os especialistas no bairro/tipo do lead, o de menor carga; sem especialista, menor carga.
 */
export function escolherCorretor(
  regras: RegrasRoleta,
  corretores: CorretorNaRoleta[],
  carga: Record<string, number>,
  lead: LeadParaDistribuir,
  ultimoAtribuido: string | null,
  excluir: readonly string[] = [],
): EscolhaRoleta | null {
  const elegiveis = corretores
    .filter((c) => c.participa && c.status === "online" && !excluir.includes(c.usuarioId))
    .filter((c) => c.limiteAtivos <= 0 || (carga[c.usuarioId] ?? 0) < c.limiteAtivos)
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR") || a.usuarioId.localeCompare(b.usuarioId));
  if (elegiveis.length === 0) return null;

  const proximoNaFila = (lista: CorretorNaRoleta[]) => {
    const i = ultimoAtribuido ? lista.findIndex((c) => c.usuarioId === ultimoAtribuido) : -1;
    if (i >= 0) return lista[(i + 1) % lista.length]!;
    // O último atribuído saiu da lista: segue a ordem a partir do nome seguinte.
    const ultimo = ultimoAtribuido ? corretores.find((c) => c.usuarioId === ultimoAtribuido) : undefined;
    if (ultimo) return lista.find((c) => c.nome.localeCompare(ultimo.nome, "pt-BR") > 0) ?? lista[0]!;
    return lista[0]!;
  };
  const menorCarga = (lista: CorretorNaRoleta[]) => {
    const minimo = Math.min(...lista.map((c) => carga[c.usuarioId] ?? 0));
    return proximoNaFila(lista.filter((c) => (carga[c.usuarioId] ?? 0) === minimo));
  };

  if (regras.tipoDistribuicao === "round_robin") {
    const c = proximoNaFila(elegiveis);
    return { usuarioId: c.usuarioId, motivo: "rodízio (próximo da fila)" };
  }
  if (regras.tipoDistribuicao === "especialidade") {
    const alvos = [lead.bairro, lead.tipoImovel].filter((v): v is string => !!v?.trim()).map(normalizar);
    const especialistas = elegiveis.filter((c) =>
      c.especialidades.some((e) => alvos.some((a) => normalizar(e) === a || a.includes(normalizar(e)))),
    );
    if (especialistas.length > 0) {
      const c = menorCarga(especialistas);
      return { usuarioId: c.usuarioId, motivo: "especialista no bairro/tipo, com menor carga" };
    }
  }
  const c = menorCarga(elegiveis);
  return { usuarioId: c.usuarioId, motivo: "menor carga de atendimento" };
}

// ---------------------------------------------------------------------------------------------------------------
// Roteiro de visitas
// ---------------------------------------------------------------------------------------------------------------

export interface PontoGeo {
  latitude: number;
  longitude: number;
}

/** Distância em linha reta (fórmula de haversine), em quilômetros. */
export function distanciaKm(a: PontoGeo, b: PontoGeo): number {
  const r = 6371;
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * r * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Ordena as paradas para o menor percurso a partir da origem (sem voltar): vizinho mais próximo seguido de 2-opt.
 * Devolve os índices das paradas na ordem de visita. É exato o suficiente para até ~15 imóveis num dia.
 */
export function ordenarParadas(origem: PontoGeo, paradas: PontoGeo[]): number[] {
  const n = paradas.length;
  if (n <= 1) return paradas.map((_, i) => i);
  const restantes = new Set(paradas.map((_, i) => i));
  const ordem: number[] = [];
  let atual = origem;
  while (restantes.size > 0) {
    let melhor = -1;
    let melhorD = Number.POSITIVE_INFINITY;
    for (const i of restantes) {
      const d = distanciaKm(atual, paradas[i]!);
      if (d < melhorD - 1e-9 || (Math.abs(d - melhorD) <= 1e-9 && i < melhor)) {
        melhorD = d;
        melhor = i;
      }
    }
    ordem.push(melhor);
    restantes.delete(melhor);
    atual = paradas[melhor]!;
  }
  const custo = (o: number[]) =>
    o.reduce((s, idx, k) => s + distanciaKm(k === 0 ? origem : paradas[o[k - 1]!]!, paradas[idx]!), 0);
  let melhorou = true;
  let melhorCusto = custo(ordem);
  while (melhorou) {
    melhorou = false;
    for (let i = 0; i < n - 1; i++) {
      for (let j = i + 1; j < n; j++) {
        const candidata = [...ordem.slice(0, i), ...ordem.slice(i, j + 1).reverse(), ...ordem.slice(j + 1)];
        const c = custo(candidata);
        if (c < melhorCusto - 1e-9) {
          ordem.splice(0, n, ...candidata);
          melhorCusto = c;
          melhorou = true;
        }
      }
    }
  }
  return ordem;
}

/** Fator de desvio das ruas sobre a linha reta e velocidade média urbana usados na estimativa de tempo. */
export const PARAMETROS_DESLOCAMENTO = { fatorRuas: 1.3, velocidadeKmH: 25 } as const;

export function estimarTrecho(a: PontoGeo, b: PontoGeo) {
  const km = distanciaKm(a, b) * PARAMETROS_DESLOCAMENTO.fatorRuas;
  return {
    km: Math.round(km * 10) / 10,
    minutos: Math.max(1, Math.round((km / PARAMETROS_DESLOCAMENTO.velocidadeKmH) * 60)),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Rateio de comissão
// ---------------------------------------------------------------------------------------------------------------

export type PapelRateio = "Imobiliária" | "Corretor Captador" | "Corretor Vendedor" | "Parceiro Co-corretagem";

export interface ParticipanteRateio {
  papel: PapelRateio;
  nome: string;
  /** Percentual da comissão total (0–100). */
  percentual: number;
  usuarioId?: string;
  parceiroId?: string;
}

export interface LinhaRateio extends ParticipanteRateio {
  valorBruto: number;
}

export class ErroRegra extends Error {}

const centavos = (v: number) => Math.round(v * 100);

/** Divide a comissão em centavos; a sobra de arredondamento fica com a primeira linha (a imobiliária). */
export function calcularRateio(valorNegocio: number, percentualComissao: number, participantes: ParticipanteRateio[]) {
  if (!(valorNegocio > 0)) throw new ErroRegra("Informe o valor do negócio.");
  if (!(percentualComissao > 0 && percentualComissao <= 100)) throw new ErroRegra("Informe o percentual da comissão.");
  if (participantes.length === 0) throw new ErroRegra("Informe quem participa do rateio.");
  for (const p of participantes) {
    if (!p.nome?.trim()) throw new ErroRegra(`Informe o nome de quem recebe como ${p.papel}.`);
    if (!(p.percentual > 0)) throw new ErroRegra(`Percentual inválido para ${p.nome}.`);
  }
  const soma = participantes.reduce((s, p) => s + p.percentual, 0);
  if (Math.abs(soma - 100) > 0.001) throw new ErroRegra(`Os percentuais somam ${soma}%; precisam somar 100%.`);
  const totalCentavos = centavos((valorNegocio * percentualComissao) / 100);
  const linhas = participantes.map((p) => ({ ...p, centavos: Math.floor((totalCentavos * p.percentual) / 100) }));
  const sobra = totalCentavos - linhas.reduce((s, l) => s + l.centavos, 0);
  linhas[0]!.centavos += sobra;
  return {
    comissaoTotal: totalCentavos / 100,
    linhas: linhas.map(({ centavos: c, ...l }): LinhaRateio => ({ ...l, valorBruto: c / 100 })),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Régua de cobrança da locação
// ---------------------------------------------------------------------------------------------------------------

export type EstagioRegua =
  | "Em dia"
  | "D-5 (Aviso Preventivo)"
  | "D-0 (Vencimento Hoje)"
  | "D+2 (Lembrete)"
  | "D+5 (Multa)"
  | "D+15 (Notificação)"
  | "D+30 (Garantia/Sinistro)";

const DIA_MS = 86_400_000;
const dataLocal = (iso: string) =>
  Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));

/** Dias entre hoje e o vencimento (negativo = faltam dias; positivo = dias de atraso). */
export function diasDoVencimento(vencimentoIso: string, hojeIso: string): number {
  return Math.round((dataLocal(hojeIso) - dataLocal(vencimentoIso)) / DIA_MS);
}

export function estagioRegua(dias: number, pago: boolean): EstagioRegua {
  if (pago) return "Em dia";
  if (dias < -5) return "Em dia";
  if (dias < 0) return "D-5 (Aviso Preventivo)";
  if (dias === 0) return "D-0 (Vencimento Hoje)";
  if (dias < 5) return "D+2 (Lembrete)";
  if (dias < 15) return "D+5 (Multa)";
  if (dias < 30) return "D+15 (Notificação)";
  return "D+30 (Garantia/Sinistro)";
}

// ---------------------------------------------------------------------------------------------------------------
// Documentos (CPF/CNPJ)
// ---------------------------------------------------------------------------------------------------------------

export const somenteDigitos = (v: string | null | undefined) => (v ?? "").replace(/\D/g, "");

export function cpfValido(v: string): boolean {
  const d = somenteDigitos(v);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const dv = (base: string, peso: number) => {
    const s = [...base].reduce((acc, n, i) => acc + Number(n) * (peso - i), 0);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(d.slice(0, 9), 10) === Number(d[9]) && dv(d.slice(0, 10), 11) === Number(d[10]);
}

export function cnpjValido(v: string): boolean {
  const d = somenteDigitos(v);
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const dv = (base: string) => {
    const pesos = base.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const s = [...base].reduce((acc, n, i) => acc + Number(n) * pesos[i]!, 0);
    const r = s % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return dv(d.slice(0, 12)) === Number(d[12]) && dv(d.slice(0, 13)) === Number(d[13]);
}

export const documentoValido = (v: string) => cpfValido(v) || cnpjValido(v);

// ---------------------------------------------------------------------------------------------------------------
// DIMOB (Declaração de Informações sobre Atividades Imobiliárias) — ficha de locação
// ---------------------------------------------------------------------------------------------------------------

/**
 * Leiaute de importação do PGD DIMOB (registros Header, R01, R02 e T9), campos de tamanho fixo:
 * numéricos alinhados à direita com zeros, alfanuméricos à esquerda com brancos, valores sem vírgula
 * (duas casas implícitas) e datas DDMMAAAA. Conferir a versão do leiaute no menu Ajuda › Instruções de
 * importação do programa da Receita do ano de entrega antes de transmitir; a validação final é a do próprio PGD.
 */
export interface DeclaranteDimob {
  cnpj: string;
  nomeEmpresarial: string;
  cpfResponsavel: string;
  endereco: string;
  uf: string;
  /** Código do município na tabela da Receita (4 dígitos), não o código IBGE. */
  codigoMunicipioRfb: string;
  retificadora?: { recibo: string };
}

export interface LocacaoDimob {
  /** Contrato (até 6 posições no leiaute). */
  numeroContrato: string;
  dataContrato: string; // AAAA-MM-DD
  locador: { documento: string; nome: string };
  locatario: { documento: string; nome: string };
  /** 12 meses (janeiro = 0) com aluguel, comissão e imposto retido, em reais. */
  meses: { aluguel: number; comissao: number; impostoRetido: number }[];
  tipoImovel: "U" | "R";
  enderecoImovel: string;
  cep: string;
  codigoMunicipioRfb: string;
  uf: string;
}

export interface PendenciaDimob {
  contrato: string;
  campo: string;
  problema: string;
}

const semAcento = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\x20-\x7E]/g, " ")
    .toUpperCase();
const alfa = (v: string, tam: number) =>
  semAcento(v ?? "")
    .slice(0, tam)
    .padEnd(tam, " ");
const num = (v: string | number, tam: number) =>
  String(v ?? "")
    .replace(/\D/g, "")
    .slice(-tam)
    .padStart(tam, "0");
const valor = (reais: number, tam = 14) => num(Math.round((reais ?? 0) * 100), tam);
const dataDimob = (iso: string) => (iso ? `${iso.slice(8, 10)}${iso.slice(5, 7)}${iso.slice(0, 4)}` : "00000000");
const docDimob = (d: string) => alfa(somenteDigitos(d), 14);

export function validarDimob(declarante: DeclaranteDimob, ano: number, locacoes: LocacaoDimob[]): PendenciaDimob[] {
  const p: PendenciaDimob[] = [];
  const decl = (campo: string, problema: string) => p.push({ contrato: "declarante", campo, problema });
  if (!cnpjValido(declarante.cnpj)) decl("cnpj", "CNPJ do declarante inválido.");
  if (!declarante.nomeEmpresarial?.trim()) decl("nomeEmpresarial", "Informe o nome empresarial.");
  if (!cpfValido(declarante.cpfResponsavel)) decl("cpfResponsavel", "CPF do responsável perante a RFB inválido.");
  if (!/^\d{4}$/.test(declarante.codigoMunicipioRfb ?? ""))
    decl("codigoMunicipioRfb", "Código do município (tabela RFB, 4 dígitos).");
  if (!/^[A-Z]{2}$/.test(declarante.uf ?? "")) decl("uf", "UF do declarante.");
  if (!(ano >= 2000 && ano <= 2100)) decl("ano", "Ano-calendário inválido.");
  for (const l of locacoes) {
    const c = l.numeroContrato || "(sem número)";
    const erro = (campo: string, problema: string) => p.push({ contrato: c, campo, problema });
    if (!l.numeroContrato?.trim()) erro("numeroContrato", "Contrato sem número.");
    if (!documentoValido(l.locador.documento)) erro("locador.documento", "CPF/CNPJ do locador inválido ou ausente.");
    if (!l.locador.nome?.trim()) erro("locador.nome", "Nome do locador ausente.");
    if (!documentoValido(l.locatario.documento))
      erro("locatario.documento", "CPF/CNPJ do locatário inválido ou ausente.");
    if (!l.locatario.nome?.trim()) erro("locatario.nome", "Nome do locatário ausente.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(l.dataContrato ?? "")) erro("dataContrato", "Data do contrato ausente.");
    if (l.meses.length !== 12) erro("meses", "São necessários os 12 meses do ano.");
    if (!/^\d{8}$/.test(somenteDigitos(l.cep))) erro("cep", "CEP do imóvel ausente.");
    if (!/^\d{4}$/.test(l.codigoMunicipioRfb ?? ""))
      erro("codigoMunicipioRfb", "Código do município do imóvel (tabela RFB).");
    if (!/^[A-Z]{2}$/.test(l.uf ?? "")) erro("uf", "UF do imóvel ausente.");
    if (!l.enderecoImovel?.trim()) erro("enderecoImovel", "Endereço do imóvel ausente.");
  }
  return p;
}

/** Gera o arquivo de importação. Lança ErroRegra se houver pendências: o arquivo nunca sai com dado inventado. */
export function gerarArquivoDimob(declarante: DeclaranteDimob, ano: number, locacoes: LocacaoDimob[]): string {
  const pendencias = validarDimob(declarante, ano, locacoes);
  if (pendencias.length > 0) throw new ErroRegra(`DIMOB com ${pendencias.length} pendência(s).`);
  const cnpj = num(declarante.cnpj, 14);
  const linhas: string[] = [];
  linhas.push(`DIMOB${" ".repeat(369)}`);
  linhas.push(
    [
      "R01",
      cnpj,
      num(ano, 4),
      declarante.retificadora ? "1" : "0",
      num(declarante.retificadora?.recibo ?? "", 10),
      "0",
      "00000000",
      "00",
      alfa(declarante.nomeEmpresarial, 60),
      num(declarante.cpfResponsavel, 11),
      alfa(declarante.endereco, 120),
      alfa(declarante.uf, 2),
      num(declarante.codigoMunicipioRfb, 4),
      " ".repeat(20),
      " ".repeat(10),
    ].join(""),
  );
  locacoes.forEach((l, i) => {
    linhas.push(
      [
        "R02",
        cnpj,
        num(ano, 4),
        num(i + 1, 5),
        docDimob(l.locador.documento),
        alfa(l.locador.nome, 60),
        docDimob(l.locatario.documento),
        alfa(l.locatario.nome, 60),
        alfa(l.numeroContrato, 6),
        dataDimob(l.dataContrato),
        ...l.meses.flatMap((m) => [valor(m.aluguel), valor(m.comissao), valor(m.impostoRetido)]),
        l.tipoImovel,
        alfa(l.enderecoImovel, 60),
        num(l.cep, 8),
        num(l.codigoMunicipioRfb, 4),
        " ".repeat(20),
        alfa(l.uf, 2),
        " ".repeat(10),
      ].join(""),
    );
  });
  linhas.push(`T9${" ".repeat(100)}`);
  return `${linhas.join("\r\n")}\r\n`;
}

// ---------------------------------------------------------------------------------------------------------------
// Vistoria
// ---------------------------------------------------------------------------------------------------------------

export const sha256 = (dados: string | Uint8Array) => createHash("sha256").update(dados).digest("hex");

/** Conteúdo que é assinado: tudo o que descreve o estado do imóvel, sem as próprias assinaturas. */
export function conteudoAssinavelVistoria(v: {
  videos?: {
    id: string;
    hashSha256: string;
    titulo: string;
    observacoes: string;
    modo: string;
    comodoNome?: string;
    item: string;
  }[];
  protocolo: string;
  imovelCodigo: string;
  tipoVistoria: string;
  medidores: unknown;
  chavesEntregues: unknown;
  comodos: { nome: string; estadoGeral: string; observacoes: string; fotos: { hashSha256?: string }[] }[];
}): string {
  return JSON.stringify({
    ...(v.videos?.length
      ? {
          videos: v.videos.map(({ id, hashSha256, titulo, observacoes, modo, comodoNome, item }) => ({
            id,
            hashSha256,
            titulo,
            observacoes,
            modo,
            comodoNome,
            item,
          })),
        }
      : {}),
    protocolo: v.protocolo,
    imovel: v.imovelCodigo,
    tipo: v.tipoVistoria,
    medidores: v.medidores,
    chaves: v.chavesEntregues,
    comodos: v.comodos.map((c) => ({
      nome: c.nome,
      estado: c.estadoGeral,
      obs: c.observacoes,
      fotos: c.fotos.map((f) => f.hashSha256 ?? null),
    })),
  });
}

export interface DiferencaVistoria {
  comodo: string;
  entrada: string | null;
  saida: string | null;
  piorou: boolean;
}

const ORDEM_ESTADO = ["Novo", "Bom", "Regular", "Reparos Necessários", "Danificado"];

/** Compara a vistoria de entrada com a de saída, cômodo a cômodo. */
export function compararVistorias(
  entrada: { comodos: { nome: string; estadoGeral: string }[] },
  saida: { comodos: { nome: string; estadoGeral: string }[] },
): DiferencaVistoria[] {
  const nomes = [...new Set([...entrada.comodos.map((c) => c.nome), ...saida.comodos.map((c) => c.nome)])];
  return nomes.map((nome) => {
    const e = entrada.comodos.find((c) => c.nome === nome)?.estadoGeral ?? null;
    const s = saida.comodos.find((c) => c.nome === nome)?.estadoGeral ?? null;
    const piorou = !!e && !!s && ORDEM_ESTADO.indexOf(s) > ORDEM_ESTADO.indexOf(e);
    return { comodo: nome, entrada: e, saida: s, piorou };
  });
}

export interface FotoVistoriaRegra {
  id: string;
  arquivo?: string;
  mime?: string;
  legenda?: string;
  dataHora?: string;
  gps?: string | null;
  hashSha256: string;
  avariaDetectada?: boolean;
  tipoAvaria?: string;
  enviadoPor?: "vistoriador" | "cliente";
}

export interface ComodoVistoriaRegra {
  nome: string;
  estadoGeral: "Novo" | "Bom" | "Regular" | "Reparos Necessários" | "Danificado";
  paredesPintura?: string;
  pisoRodape?: string;
  tetoForro?: string;
  portasFechaduras?: string;
  esquadriasJanelas?: string;
  eletrica?: string;
  hidraulica?: string;
  observacoes?: string;
  fotos: FotoVistoriaRegra[];
}

export interface LaudoIaAmbiente {
  comodo: string;
  estadoGeral: string;
  avarias: string[];
  nota: number;
  parecer: string;
}

export interface LaudoIaResultado {
  analisadoEm: string;
  escoreGeral: number;
  parecerGeral: string;
  totalAvarias: number;
  ambientes: LaudoIaAmbiente[];
}

const TERMOS_AVARIA = [
  "trinca",
  "rachadura",
  "mofo",
  "infiltra",
  "descasc",
  "furo",
  "mancha",
  "quebrad",
  "vazament",
  "lasca",
  "ferrugem",
  "solt",
  "queimad",
  "risco",
  "danificad",
];

/** Resumo automático por regras: estado geral, marcação de avaria e termos nas anotações. Não analisa a imagem das fotos. */
export function gerarLaudoVistoriaIa(
  vistoria: { comodos: ComodoVistoriaRegra[] },
  agora = new Date(),
): LaudoIaResultado {
  const ambientes: LaudoIaAmbiente[] = vistoria.comodos.map((c) => {
    const avariasEncontradas: string[] = [];
    if (c.estadoGeral === "Danificado") avariasEncontradas.push("Avarias severas relatadas no cômodo");
    if (c.estadoGeral === "Reparos Necessários")
      avariasEncontradas.push("Necessidade de manutenção/reparos identificada");

    for (const f of c.fotos) {
      if (f.avariaDetectada) {
        avariasEncontradas.push(f.tipoAvaria ? `Avaria em foto: ${f.tipoAvaria}` : "Dano ou anomalia apontada na foto");
      }
      const textoFoto = (f.legenda || "").toLowerCase();
      for (const t of TERMOS_AVARIA) {
        if (textoFoto.includes(t) && !avariasEncontradas.some((x) => x.toLowerCase().includes(t))) {
          avariasEncontradas.push(`Apontamento fotográfico: ${f.legenda}`);
          break;
        }
      }
    }

    const textoComodo = (c.observacoes || "").toLowerCase();
    for (const t of TERMOS_AVARIA) {
      if (textoComodo.includes(t) && !avariasEncontradas.some((x) => x.toLowerCase().includes(t))) {
        avariasEncontradas.push(`Observação do cômodo: ${c.observacoes}`);
        break;
      }
    }

    let nota = 9.8;
    if (c.estadoGeral === "Novo") nota = 10.0;
    else if (c.estadoGeral === "Bom") nota = 9.2;
    else if (c.estadoGeral === "Regular") nota = 7.5;
    else if (c.estadoGeral === "Reparos Necessários") nota = 5.8;
    else if (c.estadoGeral === "Danificado") nota = 3.5;

    nota = Math.max(1.0, Math.round((nota - avariasEncontradas.length * 0.8) * 10) / 10);

    const parecer =
      avariasEncontradas.length === 0
        ? `Ambiente íntegro, em conformidade com o padrão de entrega (${c.estadoGeral}).`
        : `${avariasEncontradas.length} apontamento(s) a conferir: ${avariasEncontradas.join("; ")}.`;

    return {
      comodo: c.nome,
      estadoGeral: c.estadoGeral,
      avarias: avariasEncontradas,
      nota,
      parecer,
    };
  });

  const totalAvarias = ambientes.reduce((acc, a) => acc + a.avarias.length, 0);
  const escoreGeral =
    ambientes.length > 0
      ? Math.round((ambientes.reduce((acc, a) => acc + a.nota, 0) / ambientes.length) * 10) / 10
      : 10.0;

  const parecerGeral =
    totalAvarias === 0
      ? "Nenhuma avaria registrada no estado dos cômodos, nas marcações das fotos ou nas anotações."
      : `Imóvel vistoriado com escore global ${escoreGeral}/10. Total de ${totalAvarias} apontamento(s) distribuído(s) em ${ambientes.filter((a) => a.avarias.length > 0).length} ambiente(s).`;

  return {
    analisadoEm: agora.toISOString(),
    escoreGeral,
    parecerGeral,
    totalAvarias,
    ambientes,
  };
}

export interface ComparativoItemComodo {
  comodo: string;
  estadoEntrada: string | null;
  estadoSaida: string | null;
  statusComparacao: "IDENTICO" | "DESGASTE_NATURAL" | "AVARIA_DETECTADA" | "SEM_PARAMETRO";
  parecerTecnico: string;
  avariasNovas: string[];
  responsabilidade: "locatario" | "locador_desgaste_natural" | "nenhuma";
  fotosEntrada: { id: string; legenda: string; hashSha256: string }[];
  fotosSaida: { id: string; legenda: string; hashSha256: string }[];
}

export interface ComparativoImagensResultado {
  vistoriaEntradaProtocolo: string;
  vistoriaSaidaProtocolo: string;
  dataHoraComparacao: string;
  totalComodosAnalisados: number;
  comodosConformes: number;
  comodosComAvariasNovas: number;
  parecerGeralPericial: string;
  itens: ComparativoItemComodo[];
}

/** Comparador do estado registrado entre a vistoria de Entrada e a de Saída (não analisa a imagem das fotos). */
export function compararImagensVistoriasAvancado(
  entrada: { protocolo?: string; comodos: ComodoVistoriaRegra[] },
  saida: { protocolo?: string; comodos: ComodoVistoriaRegra[] },
  agora = new Date(),
): ComparativoImagensResultado {
  const nomes = [...new Set([...entrada.comodos.map((c) => c.nome), ...saida.comodos.map((c) => c.nome)])];
  const itens: ComparativoItemComodo[] = nomes.map((nome) => {
    const ce = entrada.comodos.find((c) => c.nome === nome);
    const cs = saida.comodos.find((c) => c.nome === nome);
    const fotosEntrada = (ce?.fotos || []).map((f) => ({
      id: f.id,
      legenda: f.legenda || "",
      hashSha256: f.hashSha256,
    }));
    const fotosSaida = (cs?.fotos || []).map((f) => ({ id: f.id, legenda: f.legenda || "", hashSha256: f.hashSha256 }));

    if (!ce || !cs) {
      return {
        comodo: nome,
        estadoEntrada: ce?.estadoGeral ?? null,
        estadoSaida: cs?.estadoGeral ?? null,
        statusComparacao: "SEM_PARAMETRO",
        parecerTecnico: !ce
          ? "Cômodo adicionado na vistoria de saída sem correspondência na entrada."
          : "Cômodo da vistoria de entrada não inspecionado na saída.",
        avariasNovas: [],
        responsabilidade: "nenhuma",
        fotosEntrada,
        fotosSaida,
      };
    }

    const avariasEntrada = new Set(
      (ce.fotos || [])
        .filter((f) => f.avariaDetectada || TERMOS_AVARIA.some((t) => (f.legenda || "").toLowerCase().includes(t)))
        .map((f) => f.tipoAvaria || f.legenda || "Avaria pré-existente"),
    );

    const avariasNovas: string[] = [];
    for (const f of cs.fotos || []) {
      const texto = (f.legenda || "").toLowerCase();
      const ehAvaria = f.avariaDetectada || TERMOS_AVARIA.some((t) => texto.includes(t));
      if (ehAvaria) {
        const desc = f.tipoAvaria || f.legenda || "Dano novo detectado em foto";
        if (!avariasEntrada.has(desc)) avariasNovas.push(desc);
      }
    }

    const piorou = ORDEM_ESTADO.indexOf(cs.estadoGeral) > ORDEM_ESTADO.indexOf(ce.estadoGeral);
    if (piorou && avariasNovas.length === 0) {
      avariasNovas.push(`Estado geral regrediu de ${ce.estadoGeral} para ${cs.estadoGeral}`);
    }

    let statusComparacao: ComparativoItemComodo["statusComparacao"] = "IDENTICO";
    let responsabilidade: ComparativoItemComodo["responsabilidade"] = "nenhuma";
    let parecerTecnico = "Cômodo em perfeito estado de conservação idêntico à entrada.";

    if (avariasNovas.length > 0) {
      const apenasDesgasteUso =
        !cs.fotos.some((f) => f.avariaDetectada) &&
        ce.estadoGeral === "Novo" &&
        cs.estadoGeral === "Bom" &&
        avariasNovas.every((a) => a.includes("Estado geral regrediu"));

      if (apenasDesgasteUso) {
        statusComparacao = "DESGASTE_NATURAL";
        responsabilidade = "locador_desgaste_natural";
        parecerTecnico =
          "Desgaste natural decorrente do uso regular do imóvel (Lei 8.245/91, Art. 23, III). Sem cobrança ao locatário.";
      } else {
        statusComparacao = "AVARIA_DETECTADA";
        responsabilidade = "locatario";
        parecerTecnico = `Avarias novas detectadas que não constavam na vistoria de entrada: ${avariasNovas.join("; ")}. Sujeito a ressarcimento/reparo.`;
      }
    } else if (ce.estadoGeral !== cs.estadoGeral) {
      statusComparacao = "DESGASTE_NATURAL";
      responsabilidade = "locador_desgaste_natural";
      parecerTecnico = `Pequena variação de conservação decorrente do tempo (${ce.estadoGeral} -> ${cs.estadoGeral}).`;
    }

    return {
      comodo: nome,
      estadoEntrada: ce.estadoGeral,
      estadoSaida: cs.estadoGeral,
      statusComparacao,
      parecerTecnico,
      avariasNovas,
      responsabilidade,
      fotosEntrada,
      fotosSaida,
    };
  });

  const comodosComAvariasNovas = itens.filter((i) => i.statusComparacao === "AVARIA_DETECTADA").length;
  const comodosConformes = itens.length - comodosComAvariasNovas;
  const parecerGeralPericial =
    comodosComAvariasNovas === 0
      ? "Comparativo por regras: nenhuma avaria nova registrada na saída. Confirmar com o vistoriador."
      : `Comparativo por regras: avaria nova registrada em ${comodosComAvariasNovas} cômodo(s). Confirmar com o vistoriador antes de reparo ou desconto da caução.`;

  return {
    vistoriaEntradaProtocolo: entrada.protocolo || "VIST-ENTRADA",
    vistoriaSaidaProtocolo: saida.protocolo || "VIST-SAIDA",
    dataHoraComparacao: agora.toISOString(),
    totalComodosAnalisados: itens.length,
    comodosConformes,
    comodosComAvariasNovas,
    parecerGeralPericial,
    itens,
  };
}

/** Protocolo sequencial por empresa e ano (ex.: VIST-2026-000123). */
export const protocoloSequencial = (prefixo: string, ano: number, sequencial: number) =>
  `${prefixo}-${ano}-${String(sequencial).padStart(6, "0")}`;

// ---------------------------------------------------------------------------------------------------------------
// Reajuste anual do aluguel (IGP-M ou IPCA, séries do Banco Central)
// ---------------------------------------------------------------------------------------------------------------

/** Séries do SGS do Banco Central com a variação mensal (%) de cada índice. */
export const SERIES_INDICE = { IGPM: 189, IPCA: 433 } as const;
export type IndiceReajuste = keyof typeof SERIES_INDICE;

/** Os 12 meses ("AAAA-MM") que compõem o reajuste de um aniversário: do 12º ao 1º mês antes dele. */
export function mesesDoReajuste(anoAniversario: number, mesAniversario: number): string[] {
  return Array.from({ length: 12 }, (_, k) => {
    const d = new Date(Date.UTC(anoAniversario, mesAniversario - 1 - 12 + k, 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  });
}

export interface CalculoReajuste {
  meses: string[];
  faltando: string[];
  acumuladoPct: number | null;
  fator: number | null;
}

/**
 * Acumula as variações mensais publicadas. Se faltar algum mês da janela (índice ainda não divulgado),
 * não calcula: devolve os meses faltando para a tela mostrar "aguardando índice".
 */
export function calcularReajuste(
  variacoes: Record<string, number>,
  anoAniversario: number,
  mesAniversario: number,
): CalculoReajuste {
  const meses = mesesDoReajuste(anoAniversario, mesAniversario);
  const faltando = meses.filter((m) => typeof variacoes[m] !== "number");
  if (faltando.length > 0) return { meses, faltando, acumuladoPct: null, fator: null };
  const fator = meses.reduce((f, m) => f * (1 + variacoes[m]! / 100), 1);
  return { meses, faltando, acumuladoPct: Math.round((fator - 1) * 1_000_000) / 10_000, fator };
}

/** Novo aluguel em centavos. Índice negativo acumulado não reduz o aluguel salvo se o contrato prever. */
export function aplicarReajuste(aluguelCentavos: number, fator: number, permiteReducao = false): number {
  const novo = Math.round(aluguelCentavos * fator);
  return permiteReducao ? novo : Math.max(aluguelCentavos, novo);
}

// ---------------------------------------------------------------------------------------------------------------
// Garantias da locação e seguro contra incêndio
// ---------------------------------------------------------------------------------------------------------------

export type TipoGarantia = "seguro_incendio" | "seguro_fianca" | "caucao" | "fiador" | "titulo_capitalizacao";
export const GARANTIAS_LOCATICIAS: readonly TipoGarantia[] = [
  "seguro_fianca",
  "caucao",
  "fiador",
  "titulo_capitalizacao",
];

export interface GarantiaResumo {
  tipo: TipoGarantia;
  ativa: boolean;
  fimVigencia: string | null;
}

export type SituacaoGarantia = "vigente" | "vence_em_30_dias" | "vencida" | "sem_vigencia";

export function situacaoGarantia(fimVigencia: string | null, hojeIso: string): SituacaoGarantia {
  if (!fimVigencia) return "sem_vigencia";
  const dias = diasDoVencimento(fimVigencia, hojeIso);
  if (dias > 0) return "vencida";
  if (dias >= -30) return "vence_em_30_dias";
  return "vigente";
}

/**
 * Pendências da carteira de garantias de um contrato:
 * - mais de uma modalidade de garantia locatícia ativa (Lei 8.245/91, art. 37, parágrafo único);
 * - sem seguro contra incêndio ativo (o contrato define quem paga; a imobiliária acompanha a apólice);
 * - garantia vencida ou vencendo em até 30 dias.
 */
export function pendenciasGarantias(garantias: GarantiaResumo[], hojeIso: string): string[] {
  const ativas = garantias.filter((g) => g.ativa);
  const p: string[] = [];
  const locaticias = ativas.filter((g) => GARANTIAS_LOCATICIAS.includes(g.tipo));
  if (new Set(locaticias.map((g) => g.tipo)).size > 1)
    p.push(
      "Mais de uma modalidade de garantia locatícia ativa (vedado pelo art. 37, parágrafo único, da Lei 8.245/91).",
    );
  if (!ativas.some((g) => g.tipo === "seguro_incendio")) p.push("Sem seguro contra incêndio ativo.");
  for (const g of ativas) {
    const s = situacaoGarantia(g.fimVigencia, hojeIso);
    if (s === "vencida") p.push(`${g.tipo.replace("_", " ")} vencida em ${g.fimVigencia}.`);
    if (s === "vence_em_30_dias") p.push(`${g.tipo.replace("_", " ")} vence em ${g.fimVigencia}.`);
  }
  return p;
}
