/**
 * Arquivos SPED para o contador gerados do razão gravado do ERP e do cadastro fiscal da empresa.
 *
 * - EFD-Contribuições (PIS/COFINS): blocos 0, A, C, D, F, I, M, P, 1 e 9. As receitas do razão no período
 *   (competência, não canceladas) viram F100 com CST 01 e alíquotas do regime de apuração cadastrado.
 *   Despesas não geram crédito aqui (decisão do contador). Empresa do Simples Nacional não entrega EFD-Contribuições.
 * - ECD (SPED Contábil, leiaute 9): blocos 0, I (I010, I030, I050, I150/I155, I200/I250, I990), J e 9. Regime de
 *   caixa: lançamentos pagos no período, partida dobrada entre "Caixa e bancos" e a conta de resultado da categoria.
 * - CNPJ, UF, município IBGE, IE/IM e contador vêm do cadastro fiscal da empresa; nada é fixo.
 * - O arquivo é para conferência e validação no PVA da Receita pelo contador, que assina e transmite.
 */
import { ErroFiscal } from "./emissao-focus.ts";

export interface LancamentoContabil {
  id: string;
  tipo: "receita" | "despesa";
  categoria: string;
  descricao: string;
  valor: number;
  competencia: string;
  status: "pendente" | "pago" | "cancelado";
  dataPagamento: string | null;
  documentoRef: string | null;
}

export interface EmpresaSped {
  razaoSocial: string;
  cnpj: string;
  uf: string;
  codigoMunicipioIbge: string;
  municipio: string;
  inscricaoEstadual?: string;
  inscricaoMunicipal?: string;
  cep?: string;
  logradouro?: string;
  numero?: string;
  bairro?: string;
  regimeTributario: "simples_nacional" | "simples_excesso" | "normal";
  apuracaoPisCofins?: "cumulativo" | "nao_cumulativo";
  contador?: { nome: string; cpf: string; crc: string; cnpj?: string; email?: string };
}

export interface ArquivoSped {
  nome: string;
  conteudo: string;
  registros: number;
  avisos: string[];
}

/** Campo SPED: sem pipe nem quebra de linha. */
const c = (v: string | number | null | undefined) =>
  v === null || v === undefined
    ? ""
    : String(v)
        .replace(/[|\r\n]+/g, " ")
        .trim();
const valor = (n: number) => n.toFixed(2).replace(".", ",");
const aliquota = (n: number) => n.toFixed(4).replace(".", ",");
const data = (iso: string) => `${iso.slice(8, 10)}${iso.slice(5, 7)}${iso.slice(0, 4)}`;
const linha = (campos: (string | number | null | undefined)[]) => `|${campos.map(c).join("|")}|`;

function validarPeriodo(inicio: string, fim: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(inicio) || !/^\d{4}-\d{2}-\d{2}$/.test(fim) || fim < inicio)
    throw new ErroFiscal("Período inválido: informe início e fim no formato AAAA-MM-DD.", 400);
}

/** Fecha o arquivo: bloco 9 com a contagem por registro e o total de linhas. */
function fechar(linhas: string[]) {
  const contagem = new Map<string, number>();
  for (const l of linhas) {
    const reg = l.split("|")[1]!;
    contagem.set(reg, (contagem.get(reg) ?? 0) + 1);
  }
  const tipos = [...contagem.keys(), "9001", "9900", "9990", "9999"];
  const qtd9900 = new Set(tipos).size;
  const bloco9 = [linha(["9001", "0"])];
  for (const reg of [...new Set(tipos)]) {
    const qtd = reg === "9001" || reg === "9990" || reg === "9999" ? 1 : reg === "9900" ? qtd9900 : contagem.get(reg)!;
    bloco9.push(linha(["9900", reg, qtd]));
  }
  bloco9.push(linha(["9990", bloco9.length + 2]));
  const total = linhas.length + bloco9.length + 1;
  bloco9.push(linha(["9999", total]));
  return [...linhas, ...bloco9];
}

const blocoVazio = (bloco: string) => [linha([`${bloco}001`, "1"]), linha([`${bloco}990`, "2"])];

function exigirEmpresa(e: EmpresaSped | null): EmpresaSped {
  if (!e) throw new ErroFiscal("Cadastre os dados fiscais da empresa (CNPJ, UF, município IBGE e contador).", 409);
  if (!e.contador) throw new ErroFiscal("Cadastre o contador responsável (nome, CPF e CRC) nos dados fiscais.", 409);
  return e;
}

export function gerarEfdContribuicoes(
  empresa: EmpresaSped | null,
  lancamentos: LancamentoContabil[],
  inicio: string,
  fim: string,
): ArquivoSped {
  validarPeriodo(inicio, fim);
  const e = exigirEmpresa(empresa);
  if (e.regimeTributario !== "normal")
    throw new ErroFiscal("Empresa do Simples Nacional não entrega EFD-Contribuições.", 422);
  if (!e.apuracaoPisCofins)
    throw new ErroFiscal("Informe o regime de apuração do PIS/COFINS (cumulativo ou não cumulativo).", 409);
  const cumulativo = e.apuracaoPisCofins === "cumulativo";
  const [aliqPis, aliqCofins] = cumulativo ? [0.65, 3] : [1.65, 7.6];
  const receitas = lancamentos
    .filter((l) => l.tipo === "receita" && l.status !== "cancelado" && l.valor > 0)
    .filter((l) => l.competencia >= inicio && l.competencia <= fim)
    .sort((a, b) => a.competencia.localeCompare(b.competencia) || a.id.localeCompare(b.id));
  const ct = e.contador!;
  const linhas: string[] = [
    linha([
      "0000",
      "006",
      "0",
      "",
      "",
      data(inicio),
      data(fim),
      e.razaoSocial,
      e.cnpj,
      e.uf,
      e.codigoMunicipioIbge,
      "",
      "00",
      "9",
    ]),
    linha(["0001", "0"]),
    linha([
      "0100",
      ct.nome,
      ct.cpf,
      ct.crc,
      ct.cnpj ?? "",
      e.cep ?? "",
      e.logradouro ?? "",
      e.numero ?? "",
      "",
      e.bairro ?? "",
      "",
      "",
      ct.email ?? "",
      e.codigoMunicipioIbge,
    ]),
    cumulativo ? linha(["0110", "2", "", "", "9"]) : linha(["0110", "1", "1", "1", ""]),
    linha([
      "0140",
      "",
      e.razaoSocial,
      e.cnpj,
      e.uf,
      e.inscricaoEstadual ?? "",
      e.codigoMunicipioIbge,
      e.inscricaoMunicipal ?? "",
      "",
    ]),
  ];
  linhas.push(linha(["0990", linhas.length + 1]));
  linhas.push(...blocoVazio("A"), ...blocoVazio("C"), ...blocoVazio("D"));
  if (receitas.length) {
    const f = [linha(["F001", "0"]), linha(["F010", e.cnpj])];
    for (const r of receitas) {
      const v = Math.round(r.valor * 100) / 100;
      f.push(
        linha([
          "F100",
          "1",
          "",
          "",
          data(r.competencia),
          valor(v),
          "01",
          valor(v),
          aliquota(aliqPis),
          valor((v * aliqPis) / 100),
          "01",
          valor(v),
          aliquota(aliqCofins),
          valor((v * aliqCofins) / 100),
          "",
          "",
          "",
          "",
          `${r.categoria} - ${r.documentoRef ?? r.descricao}`.slice(0, 200),
        ]),
      );
    }
    f.push(linha(["F990", f.length + 1]));
    linhas.push(...f);
  } else linhas.push(...blocoVazio("F"));
  linhas.push(...blocoVazio("I"), ...blocoVazio("M"), ...blocoVazio("P"), ...blocoVazio("1"));
  const final = fechar(linhas);
  const avisos = [
    "Bloco M (apuração) sai sem dados: o contador apura e completa no PVA.",
    "Despesas do razão não geram crédito de PIS/COFINS neste arquivo.",
    ...(receitas.length ? [] : ["Nenhuma receita no razão para o período: bloco F sem dados."]),
  ];
  return {
    nome: `EFD-Contribuicoes_${e.cnpj}_${inicio.slice(0, 7).replace("-", "")}.txt`,
    conteudo: `${final.join("\r\n")}\r\n`,
    registros: final.length,
    avisos,
  };
}

const slug = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120) || "SEM CATEGORIA";

export function gerarEcd(
  empresa: EmpresaSped | null,
  lancamentos: LancamentoContabil[],
  inicio: string,
  fim: string,
): ArquivoSped {
  validarPeriodo(inicio, fim);
  const e = exigirEmpresa(empresa);
  const pagos = lancamentos
    .filter((l) => l.status === "pago" && l.dataPagamento && l.valor > 0)
    .filter((l) => l.dataPagamento! >= inicio && l.dataPagamento! <= fim)
    .sort((a, b) => a.dataPagamento!.localeCompare(b.dataPagamento!) || a.id.localeCompare(b.id));
  // Plano de contas: Caixa e bancos + uma conta analítica por categoria de receita/despesa do razão.
  const CAIXA = "1.1.01";
  const contas = new Map<string, { codigo: string; nome: string; tipo: "receita" | "despesa" }>();
  for (const l of pagos) {
    const chave = `${l.tipo}:${slug(l.categoria)}`;
    if (!contas.has(chave)) {
      const n = [...contas.values()].filter((x) => x.tipo === l.tipo).length + 1;
      contas.set(chave, {
        codigo: `${l.tipo === "receita" ? "4.1" : "4.2"}.${String(n).padStart(3, "0")}`,
        nome: slug(l.categoria),
        tipo: l.tipo,
      });
    }
  }
  const contaDe = (l: LancamentoContabil) => contas.get(`${l.tipo}:${slug(l.categoria)}`)!.codigo;
  const dtPlano = data(inicio);
  const plano = [
    linha(["I050", dtPlano, "01", "S", "1", "1", "", "ATIVO"]),
    linha(["I050", dtPlano, "01", "S", "2", "1.1", "1", "ATIVO CIRCULANTE"]),
    linha(["I050", dtPlano, "01", "A", "3", CAIXA, "1.1", "CAIXA E BANCOS"]),
    linha(["I050", dtPlano, "04", "S", "1", "4", "", "CONTAS DE RESULTADO"]),
    linha(["I050", dtPlano, "04", "S", "2", "4.1", "4", "RECEITAS"]),
    ...[...contas.values()]
      .filter((x) => x.tipo === "receita")
      .map((x) => linha(["I050", dtPlano, "04", "A", "3", x.codigo, "4.1", x.nome])),
    linha(["I050", dtPlano, "04", "S", "2", "4.2", "4", "DESPESAS"]),
    ...[...contas.values()]
      .filter((x) => x.tipo === "despesa")
      .map((x) => linha(["I050", dtPlano, "04", "A", "3", x.codigo, "4.2", x.nome])),
  ];
  // Saldos mensais (I150/I155) das contas analíticas, partindo de zero no início do período.
  const saldos: string[] = [];
  const meses = [...new Set(pagos.map((l) => l.dataPagamento!.slice(0, 7)))].sort();
  const acumulado = new Map<string, number>(); // positivo = devedor
  for (const mes of meses) {
    const doMes = pagos.filter((l) => l.dataPagamento!.startsWith(mes));
    const ini = mes === inicio.slice(0, 7) ? inicio : `${mes}-01`;
    const ultimo = new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 0)).toISOString().slice(0, 10);
    saldos.push(linha(["I150", data(ini), data(ultimo < fim ? ultimo : fim)]));
    const mov = new Map<string, { deb: number; cred: number }>();
    const somar = (conta: string, deb: number, cred: number) => {
      const m = mov.get(conta) ?? { deb: 0, cred: 0 };
      mov.set(conta, { deb: m.deb + deb, cred: m.cred + cred });
    };
    for (const l of doMes) {
      if (l.tipo === "receita") {
        somar(CAIXA, l.valor, 0);
        somar(contaDe(l), 0, l.valor);
      } else {
        somar(contaDe(l), l.valor, 0);
        somar(CAIXA, 0, l.valor);
      }
    }
    for (const [conta, m] of [...mov].sort(([a], [b]) => a.localeCompare(b))) {
      const inicial = acumulado.get(conta) ?? 0;
      const final = Math.round((inicial + m.deb - m.cred) * 100) / 100;
      acumulado.set(conta, final);
      saldos.push(
        linha([
          "I155",
          conta,
          "",
          valor(Math.abs(inicial)),
          inicial < 0 ? "C" : "D",
          valor(m.deb),
          valor(m.cred),
          valor(Math.abs(final)),
          final < 0 ? "C" : "D",
        ]),
      );
    }
  }
  const diario: string[] = [];
  pagos.forEach((l, i) => {
    const v = Math.round(l.valor * 100) / 100;
    const hist = `${l.descricao}${l.documentoRef ? ` (${l.documentoRef})` : ""}`.slice(0, 250);
    diario.push(linha(["I200", String(i + 1), data(l.dataPagamento!), valor(v), "N", ""]));
    const [deb, cred] = l.tipo === "receita" ? [CAIXA, contaDe(l)] : [contaDe(l), CAIXA];
    diario.push(linha(["I250", deb, "", valor(v), "D", "", "", hist, ""]));
    diario.push(linha(["I250", cred, "", valor(v), "C", "", "", hist, ""]));
  });
  const bloco0 = [
    linha([
      "0000",
      "LECD",
      data(inicio),
      data(fim),
      e.razaoSocial,
      e.cnpj,
      e.uf,
      e.inscricaoEstadual ?? "",
      e.codigoMunicipioIbge,
      e.inscricaoMunicipal ?? "",
      "",
      "0",
      "0",
      "0",
      "",
      "0",
      "0",
      "",
      "N",
      "N",
      "0",
      "0",
      "",
    ]),
    linha(["0001", "0"]),
    linha(["0007", "00", ""]),
  ];
  bloco0.push(linha(["0990", bloco0.length + 1]));
  const corpoI = [linha(["I010", "G", "9.00"]), "", ...plano, ...saldos, ...diario];
  const blocoJ = blocoVazio("J");
  // Quantidade de linhas do arquivo para o termo de abertura (I030): conta tudo, inclusive o bloco 9.
  const montar = (qtdLinhas: number) => {
    const i030 = linha([
      "I030",
      "TERMO DE ABERTURA",
      "1",
      "LIVRO DIARIO GERAL",
      qtdLinhas,
      e.razaoSocial,
      "",
      e.cnpj,
      "",
      "",
      e.municipio,
      data(fim),
    ]);
    const blocoI = [linha(["I001", "0"]), ...corpoI.map((l) => (l === "" ? i030 : l))];
    blocoI.push(linha(["I990", blocoI.length + 1]));
    return fechar([...bloco0, ...blocoI, ...blocoJ]);
  };
  let final = montar(0);
  final = montar(final.length);
  return {
    nome: `ECD_${e.cnpj}_${inicio.slice(0, 4)}.txt`,
    conteudo: `${final.join("\r\n")}\r\n`,
    registros: final.length,
    avisos: [
      "Regime de caixa: só lançamentos pagos no período, a partir do razão do ERP.",
      "Bloco J (balanço e DRE) sai sem dados: o contador completa no PVA antes de assinar.",
      ...(pagos.length ? [] : ["Nenhum lançamento pago no período."]),
    ],
  };
}
