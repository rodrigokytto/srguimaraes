/**
 * Preenchimento automático da ficha do dossiê a partir dos documentos lidos.
 *
 * Cada sugestão diz o campo da ficha, o valor proposto, o documento e o trecho de onde veio. Campo vazio é
 * preenchido sozinho (aplicarVazios); campo já preenchido com valor diferente vira conflito para a pessoa
 * decidir na tela. Valores revisados por pessoa valem mais que os só extraídos.
 */
import { randomUUID } from "node:crypto";
import {
  camposDoDocumento,
  type Dossie,
  ESTADOS_CIVIS,
  type EstadoCivil,
  type Ficha,
  type Papel,
  type Parte,
  type RegimeBens,
  ROTULO_PAPEL,
} from "./dossie.ts";
import type { Documento } from "./servico.ts";
import { cpfValido, mesmoNome, numeroBr, somenteDigitos } from "./validacao.ts";

export interface Sugestao {
  /** "partes.<id>.<campo>", "novaParte.<papel>.<campo>", "imovel.<campo>", "condicoes.<campo>", "bancario.<campo>". */
  caminho: string;
  rotulo: string;
  atual: string | number | null;
  proposto: string | number;
  documentoId: string;
  documento: string;
  trecho: string;
  revisado: boolean;
  conflito: boolean;
}

const vazio = (v: unknown) => v === null || v === undefined || (typeof v === "string" && !v.trim());

export function estadoCivilDe(t: string): EstadoCivil | null {
  const n = t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  if (/uniao|convivente|companheir/.test(n)) return "uniao_estavel";
  if (/casad/.test(n)) return "casado";
  if (/divorc/.test(n)) return "divorciado";
  if (/separad/.test(n)) return "separado";
  if (/viuv/.test(n)) return "viuvo";
  if (/solteir/.test(n)) return "solteiro";
  return (ESTADOS_CIVIS as readonly string[]).includes(n) ? (n as EstadoCivil) : null;
}
export function regimeDe(t: string): RegimeBens | null {
  const n = t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  if (/parcial/.test(n)) return "comunhao_parcial";
  if (/universal/.test(n)) return "comunhao_universal";
  if (/separa/.test(n)) return "separacao_total";
  if (/particip|aquest/.test(n)) return "participacao_final";
  return null;
}
const centavos = (t: string) => {
  const n = numeroBr(t);
  return n === null ? null : Math.round(n * 100);
};
const pagamentoDe = (t: string) => {
  const n = t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  if (/financ/.test(n)) return "financiado";
  if (/parcel/.test(n)) return "parcelado";
  if (/vista/.test(n)) return "a_vista";
  return null;
};

const ROTULO_CAMPO: Record<string, string> = {
  nome: "Nome",
  cpf: "CPF",
  rg: "RG",
  estadoCivil: "Estado civil",
  regimeBens: "Regime de bens",
  profissao: "Profissão",
  telefone: "Telefone",
  email: "E-mail",
  endereco: "Endereço",
  matricula: "Matrícula",
  cartorio: "Cartório",
  areaTerreno: "Área do terreno (m²)",
  areaConstruida: "Área construída (m²)",
  inscricaoIptu: "Inscrição do IPTU",
  ucEnergia: "UC de energia",
  ucAgua: "UC de água",
  valorCondominio: "Condomínio",
  descricao: "Descrição do imóvel",
  valor: "Valor de venda",
  formaPagamento: "Forma de pagamento",
  comissaoPct: "Comissão (%)",
  aluguel: "Aluguel",
  pctPrimeiroAluguel: "% do 1º aluguel",
  pctAdministracao: "% de administração",
  pctRenovacao: "% na renovação",
  iptuPor: "IPTU por conta de",
  pinturaRegra: "Regra da pintura",
  captadoPor: "Captado por",
  observacoes: "Observações",
  banco: "Banco",
  agencia: "Agência",
  conta: "Conta",
  pix: "Chave Pix",
  titularCpf: "CPF do titular da conta",
};

/** Lê o valor atual de um caminho da ficha. */
function valorAtual(f: Ficha, caminho: string): string | number | null {
  const [bloco, a, b] = caminho.split(".");
  if (bloco === "partes") {
    const p = f.partes.find((x) => x.id === a) as unknown as Record<string, unknown> | undefined;
    return (p?.[b ?? ""] as string | number | null | undefined) ?? null;
  }
  if (bloco === "novaParte") return null;
  const obj = (f as unknown as Record<string, Record<string, unknown>>)[bloco ?? ""];
  return (obj?.[a ?? ""] as string | number | null | undefined) ?? null;
}

/** Sugestões de preenchimento a partir de todos os documentos ligados ao dossiê. */
export function sugestoesPreenchimento(dossie: Dossie, documentos: Map<string, Documento>): Sugestao[] {
  const f = dossie.ficha;
  const lista: Sugestao[] = [];
  const vistos = new Set<string>();
  const sugerir = (
    caminho: string,
    proposto: string | number | null,
    d: Documento,
    campo: string,
    rotuloExtra = "",
  ) => {
    if (proposto === null || proposto === "" || vistos.has(caminho)) return;
    const { trechos, revisado } = camposDoDocumento(d);
    const atual = valorAtual(f, caminho);
    const igual =
      typeof proposto === "string" && typeof atual === "string"
        ? proposto.trim().toLowerCase() === atual.trim().toLowerCase() ||
          (somenteDigitos(proposto).length >= 6 && somenteDigitos(proposto) === somenteDigitos(atual))
        : proposto === atual;
    if (igual) return;
    vistos.add(caminho);
    const chave = caminho.split(".").pop() ?? "";
    lista.push({
      caminho,
      rotulo: `${rotuloExtra}${ROTULO_CAMPO[chave] ?? chave}`,
      atual,
      proposto,
      documentoId: d.id,
      documento: d.versoes[d.versoes.length - 1]?.nomeArquivo ?? d.tipo,
      trecho: trechos.get(campo) ?? "campo conferido na revisão",
      revisado,
      conflito: !vazio(atual),
    });
  };
  const parteDe = (papel: Papel) => f.partes.find((p) => p.papel === papel);
  const destinoParte = (papel: Papel) => {
    const p = parteDe(papel);
    return p ? `partes.${p.id}` : `novaParte.${papel}`;
  };

  for (const v of dossie.documentos) {
    const d = documentos.get(v.documentoId);
    if (!d || d.estado === "rejeitado" || d.estado === "descartado") continue;
    const { valores: c } = camposDoDocumento(d);
    const g = (k: string) => c.get(k)?.trim() ?? "";
    const parte = v.parteId ? f.partes.find((p) => p.id === v.parteId) : undefined;
    const base = parte ? `partes.${parte.id}` : null;
    const quem = parte ? `${ROTULO_PAPEL[parte.papel]}: ` : "";

    if (base && ["rg", "cnh", "cin"].includes(d.tipo)) {
      sugerir(`${base}.nome`, g("nome"), d, "nome", quem);
      if (cpfValido(g("cpf"))) sugerir(`${base}.cpf`, g("cpf"), d, "cpf", quem);
      if (d.tipo !== "cnh") sugerir(`${base}.rg`, g("rg"), d, "rg", quem);
    }
    if (base && v.item === "residencia") sugerir(`${base}.endereco`, g("endereco"), d, "endereco", quem);
    if (base && d.tipo === "certidao_casamento" && parte) {
      const n1 = g("nome_conjuge_1");
      const n2 = g("nome_conjuge_2");
      const ec = /div[oó]rcio/i.test(g("averbacoes")) ? "divorciado" : "casado";
      sugerir(`${base}.estadoCivil`, ec, d, "averbacoes", quem);
      sugerir(`${base}.regimeBens`, regimeDe(g("regime_bens")), d, "regime_bens", quem);
      const outro = parte.nome && mesmoNome(n1, parte.nome) ? n2 : parte.nome && mesmoNome(n2, parte.nome) ? n1 : "";
      const papelConjuge = `conjuge_${parte.papel}` as Papel;
      if (ec === "casado" && outro && (ROTULO_PAPEL as Record<string, string>)[papelConjuge])
        sugerir(
          `${destinoParte(papelConjuge)}.nome`,
          outro,
          d,
          outro === n1 ? "nome_conjuge_1" : "nome_conjuge_2",
          `${ROTULO_PAPEL[papelConjuge]}: `,
        );
    }
    if (d.tipo === "matricula_imovel" && v.item === "matricula") {
      sugerir("imovel.matricula", somenteDigitos(g("numero_matricula")) || null, d, "numero_matricula");
      sugerir("imovel.cartorio", g("cartorio"), d, "cartorio");
      sugerir("imovel.areaTerreno", numeroBr(g("area_terreno")), d, "area_terreno");
      sugerir("imovel.areaConstruida", numeroBr(g("area_construida")), d, "area_construida");
      sugerir("imovel.endereco", g("endereco_imovel"), d, "endereco_imovel");
    }
    if (d.tipo === "iptu") {
      sugerir("imovel.inscricaoIptu", g("inscricao_imobiliaria"), d, "inscricao_imobiliaria");
      sugerir("imovel.endereco", g("endereco"), d, "endereco");
    }
    if (d.tipo === "conta_consumo" && (v.item === "energia" || v.item === "agua"))
      sugerir(
        `imovel.${v.item === "energia" ? "ucEnergia" : "ucAgua"}`,
        g("unidade_consumidora"),
        d,
        "unidade_consumidora",
      );
    if (d.tipo === "comprovante_bancario") {
      for (const [k, campo] of [
        ["banco", "banco"],
        ["agencia", "agencia"],
        ["conta", "conta"],
        ["pix", "pix"],
      ] as const)
        sugerir(`bancario.${k}`, g(campo), d, campo);
      if (cpfValido(g("cpf"))) sugerir("bancario.titularCpf", g("cpf"), d, "cpf");
    }
    if (d.tipo === "procuracao") {
      sugerir(`${destinoParte("procurador")}.nome`, g("outorgado"), d, "outorgado", "Procurador: ");
      if (cpfValido(g("cpf_outorgado")))
        sugerir(`${destinoParte("procurador")}.cpf`, g("cpf_outorgado"), d, "cpf_outorgado", "Procurador: ");
    }
    if (d.tipo === "ficha_captacao") {
      const dono = destinoParte("proprietario");
      const conj = destinoParte("conjuge_proprietario");
      const P = "Proprietário: ";
      const C = "Cônjuge: ";
      sugerir(`${dono}.nome`, g("proprietario_nome"), d, "proprietario_nome", P);
      if (cpfValido(g("proprietario_cpf"))) sugerir(`${dono}.cpf`, g("proprietario_cpf"), d, "proprietario_cpf", P);
      sugerir(`${dono}.rg`, g("proprietario_rg"), d, "proprietario_rg", P);
      sugerir(`${dono}.estadoCivil`, estadoCivilDe(g("proprietario_estado_civil")), d, "proprietario_estado_civil", P);
      sugerir(`${dono}.regimeBens`, regimeDe(g("proprietario_regime_bens")), d, "proprietario_regime_bens", P);
      sugerir(`${dono}.profissao`, g("proprietario_profissao"), d, "proprietario_profissao", P);
      sugerir(`${dono}.telefone`, g("proprietario_telefone"), d, "proprietario_telefone", P);
      sugerir(`${dono}.email`, g("proprietario_email"), d, "proprietario_email", P);
      sugerir(`${dono}.endereco`, g("proprietario_endereco"), d, "proprietario_endereco", P);
      if (g("conjuge_nome")) {
        sugerir(`${conj}.nome`, g("conjuge_nome"), d, "conjuge_nome", C);
        if (cpfValido(g("conjuge_cpf"))) sugerir(`${conj}.cpf`, g("conjuge_cpf"), d, "conjuge_cpf", C);
        sugerir(`${conj}.rg`, g("conjuge_rg"), d, "conjuge_rg", C);
        sugerir(`${conj}.profissao`, g("conjuge_profissao"), d, "conjuge_profissao", C);
        sugerir(`${conj}.telefone`, g("conjuge_telefone"), d, "conjuge_telefone", C);
      }
      sugerir("imovel.endereco", g("imovel_endereco"), d, "imovel_endereco");
      sugerir("imovel.matricula", somenteDigitos(g("imovel_matricula")) || null, d, "imovel_matricula");
      sugerir("imovel.cartorio", g("imovel_cartorio"), d, "imovel_cartorio");
      sugerir("imovel.areaTerreno", numeroBr(g("imovel_area_terreno")), d, "imovel_area_terreno");
      sugerir("imovel.areaConstruida", numeroBr(g("imovel_area_construida")), d, "imovel_area_construida");
      sugerir("imovel.inscricaoIptu", g("imovel_inscricao_iptu"), d, "imovel_inscricao_iptu");
      sugerir("imovel.descricao", g("imovel_descricao"), d, "imovel_descricao");
      sugerir("imovel.ucEnergia", g("uc_energia"), d, "uc_energia");
      sugerir("imovel.ucAgua", g("uc_agua"), d, "uc_agua");
      sugerir("imovel.valorCondominio", centavos(g("valor_condominio")), d, "valor_condominio");
      sugerir("condicoes.valor", centavos(g("valor_venda")), d, "valor_venda");
      sugerir("condicoes.formaPagamento", pagamentoDe(g("forma_pagamento")), d, "forma_pagamento");
      sugerir("condicoes.comissaoPct", numeroBr(g("comissao_percentual")), d, "comissao_percentual");
      sugerir("condicoes.aluguel", centavos(g("valor_aluguel")), d, "valor_aluguel");
      sugerir(
        "condicoes.pctPrimeiroAluguel",
        numeroBr(g("percentual_primeiro_aluguel")),
        d,
        "percentual_primeiro_aluguel",
      );
      sugerir("condicoes.pctAdministracao", numeroBr(g("percentual_administracao")), d, "percentual_administracao");
      sugerir("condicoes.pctRenovacao", numeroBr(g("percentual_renovacao")), d, "percentual_renovacao");
      const iptu = g("iptu_responsavel").toLowerCase();
      sugerir(
        "condicoes.iptuPor",
        /inquil|locat/.test(iptu) ? "inquilino" : /propriet|locador/.test(iptu) ? "proprietario" : null,
        d,
        "iptu_responsavel",
      );
      sugerir("condicoes.pinturaRegra", g("regra_pintura"), d, "regra_pintura");
      sugerir("condicoes.captadoPor", g("captador"), d, "captador");
      const obs = [g("proposta") && `Proposta: ${g("proposta")}`, g("ir_responsavel") && `IR: ${g("ir_responsavel")}`]
        .filter(Boolean)
        .join(" · ");
      sugerir("condicoes.observacoes", obs || null, d, "proposta");
      for (const [k, campo] of [
        ["banco", "banco"],
        ["agencia", "agencia"],
        ["conta", "conta"],
        ["pix", "pix"],
      ] as const)
        sugerir(`bancario.${k}`, g(campo), d, campo);
      if (cpfValido(g("titular_conta_cpf")))
        sugerir("bancario.titularCpf", g("titular_conta_cpf"), d, "titular_conta_cpf");
    }
  }
  // Revisado por pessoa primeiro; depois sem conflito.
  return lista.sort((a, b) => Number(b.revisado) - Number(a.revisado) || Number(a.conflito) - Number(b.conflito));
}

const novaParteVazia = (papel: Papel): Parte => ({
  id: randomUUID(),
  papel,
  pessoaId: null,
  nome: "",
  cpf: "",
  rg: "",
  estadoCivil: null,
  regimeBens: null,
  profissao: "",
  telefone: "",
  email: "",
  endereco: "",
  pep: null,
});

/** Aplica as sugestões escolhidas na ficha (cópia). Devolve a ficha nova e os caminhos aplicados. */
export function aplicarSugestoes(ficha: Ficha, sugestoes: Sugestao[]): { ficha: Ficha; aplicados: string[] } {
  const f = structuredClone(ficha);
  const novas = new Map<string, Parte>();
  const aplicados: string[] = [];
  for (const s of sugestoes) {
    const [bloco, a, b] = s.caminho.split(".");
    if (!a) continue;
    if (bloco === "partes" || bloco === "novaParte") {
      let p = bloco === "partes" ? f.partes.find((x) => x.id === a) : novas.get(a);
      if (!p && bloco === "novaParte") {
        p = novaParteVazia(a as Papel);
        novas.set(a, p);
        f.partes.push(p);
      }
      if (!p || !b) continue;
      (p as unknown as Record<string, unknown>)[b] = s.proposto;
    } else if (bloco === "imovel" || bloco === "condicoes" || bloco === "bancario") {
      (f[bloco] as unknown as Record<string, unknown>)[a] = s.proposto;
    } else continue;
    aplicados.push(s.caminho);
  }
  return { ficha: f, aplicados };
}
