/** Carga CSV com serviço autorizado injetado. A CLI valida; nunca afirma persistir dados em memória. */
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { z } from "zod";
import { type EntradaRegistro, entradaRegistro, type ServicoCliente360 } from "../src/cliente360.ts";
import { analisarEmail, normalizarTelefone } from "../src/contatos.ts";
import { normalizarDocumento } from "../src/documentos.ts";

const CAMPOS = new Set([
  "id_externo",
  "nome",
  "documento",
  "cpf",
  "cnpj",
  "email",
  "telefone",
  "nascimento",
  "logradouro",
  "numero",
  "complemento",
  "bairro",
  "cidade",
  "uf",
  "cep",
]);
type Opcoes = { empresaNome?: string; autor?: string; atualizarExistentes?: boolean };
type ErroCarga = {
  linha: number;
  codigo: "colunas" | "nome" | "documento" | "identidade" | "contato" | "data" | "duplicado" | "contrato" | "gravacao";
};

/** Aspas escapadas, separador brasileiro, BOM, CRLF e quebras de linha dentro da célula. */
function lerCSV(texto: string) {
  if (texto.includes("\ufffd")) throw Error("Use CSV em UTF-8.");
  texto = texto.replace(/^\uFEFF/, "");
  let aspas = false,
    virgulas = 0,
    pontos = 0;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (c === '"') {
      if (aspas && texto[i + 1] === '"') {
        i++;
        continue;
      }
      aspas = !aspas;
    } else if (!aspas) {
      if (c === "\n" || c === "\r") break;
      if (c === ",") virgulas++;
      if (c === ";") pontos++;
    }
  }
  const separador = pontos > virgulas ? ";" : ",";
  const linhas: { linha: number; colunas: string[] }[] = [];
  let colunas: string[] = [],
    campo = "",
    citado = false,
    fechou = false,
    fisica = 1,
    inicio = 1;
  const fecharCampo = () => {
    colunas.push(campo.trim());
    campo = "";
    fechou = false;
  };
  const fecharLinha = () => {
    fecharCampo();
    if (colunas.some(Boolean)) linhas.push({ linha: inicio, colunas });
    colunas = [];
    inicio = fisica;
  };
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]!;
    if (citado) {
      if (c === '"') {
        if (texto[i + 1] === '"') {
          campo += '"';
          i++;
        } else {
          citado = false;
          fechou = true;
        }
      } else {
        campo += c;
        if (c === "\n") fisica++;
      }
    } else if (c === '"') {
      if (campo.trim() || fechou) throw Error("CSV com aspas inválidas.");
      campo = "";
      citado = true;
    } else if (c === separador) fecharCampo();
    else if (c === "\r" || c === "\n") {
      if (c === "\r" && texto[i + 1] === "\n") i++;
      fisica++;
      fecharLinha();
    } else if (!fechou || /\s/.test(c)) campo += c;
    else throw Error("CSV com conteúdo após aspas.");
  }
  if (citado) throw Error("CSV com aspas não encerradas.");
  if (campo || colunas.length) fecharLinha();
  if (linhas.length < 2 || linhas.length > 10001) throw Error("Carga exige cabeçalho e até 10.000 registros.");
  return linhas;
}

const cabecalho = (s: string) => {
  const n = s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, "_");
  return (
    (
      {
        id: "id_externo",
        codigo: "id_externo",
        idexterno: "id_externo",
        e_mail: "email",
        emails: "email",
        telefones: "telefone",
        celular: "telefone",
      } as Record<string, string>
    )[n] ?? n
  );
};
function lerArquivo(caminho: string) {
  if (statSync(caminho).size > 10_000_000) throw Error("CSV excede 10 MB.");
  return readFileSync(caminho, "utf8");
}

export function prepararCargaCSV(texto: string, tenantId: string, empresaId: string, opcoes: Opcoes = {}) {
  if (!z.string().uuid().safeParse(tenantId).success || !z.string().uuid().safeParse(empresaId).success)
    throw Error("Contexto da carga inválido.");
  const linhas = lerCSV(texto),
    nomes = linhas[0]!.colunas.map(cabecalho);
  if (!nomes.includes("nome") || nomes.some((n) => !CAMPOS.has(n)) || new Set(nomes).size !== nomes.length)
    throw Error("Cabeçalho inválido ou campo fora do contrato de cadastro.");
  const registros: { linha: number; dados: EntradaRegistro }[] = [],
    erros: ErroCarga[] = [],
    ids = new Set<string>();
  for (const linha of linhas.slice(1)) {
    const erro = (codigo: ErroCarga["codigo"]) => erros.push({ linha: linha.linha, codigo });
    if (linha.colunas.length !== nomes.length) {
      erro("colunas");
      continue;
    }
    const r = Object.fromEntries(nomes.map((n, i) => [n, linha.colunas[i]!]));
    if (!r.nome || !/\p{L}/u.test(r.nome) || r.nome.length < 2) {
      erro("nome");
      continue;
    }
    const documentos = [r.documento, r.cpf, r.cnpj].filter(Boolean).map((d) => normalizarDocumento(d!));
    if (documentos.some((d) => !d) || new Set(documentos.map((d) => d!.documento)).size > 1) {
      erro("documento");
      continue;
    }
    const doc = documentos[0];
    const idExterno =
      r.id_externo || (doc ? `doc-${doc.tipo}-${createHash("sha256").update(doc.documento).digest("hex")}` : "");
    if (!idExterno) {
      erro("identidade");
      continue;
    }
    if (ids.has(idExterno)) {
      erro("duplicado");
      continue;
    }
    ids.add(idExterno);
    const emails = r.email ? r.email.split("|").map((v) => v.trim()) : [];
    const telefones = r.telefone ? r.telefone.split("|").map((v) => v.trim()) : [];
    if (emails.some((v) => !analisarEmail(v)) || telefones.some((v) => !normalizarTelefone(v))) {
      erro("contato");
      continue;
    }
    let nascimento = r.nascimento || undefined;
    if (nascimento) {
      nascimento = nascimento.replace(/^(\d{2})\/(\d{2})\/(\d{4})$/, "$3-$2-$1");
      const instante = Date.parse(nascimento + "T00:00:00Z");
      if (!Number.isFinite(instante) || new Date(instante).toISOString().slice(0, 10) !== nascimento) {
        erro("data");
        continue;
      }
    }
    const endereco = Object.fromEntries(
      ["logradouro", "numero", "complemento", "bairro", "cidade", "uf", "cep"]
        .filter((k) => r[k])
        .map((k) => [k, k === "uf" ? r[k]!.toUpperCase() : r[k]]),
    );
    const entrada = entradaRegistro.safeParse({
      sistema: "carga_historico",
      idExterno,
      empresaId,
      empresaTipo: "imobiliaria",
      empresaNome: opcoes.empresaNome ?? "Imobiliária",
      nome: r.nome,
      ...(doc ? { documento: doc.documento, tipo: doc.tipo } : {}),
      ...(nascimento ? { nascimento } : {}),
      emails,
      telefones,
      ...(Object.keys(endereco).length ? { endereco } : {}),
      consentimentos: [],
      verificados: [],
      vinculos: [],
    });
    if (!entrada.success) {
      erro("contrato");
      continue;
    }
    registros.push({ linha: linha.linha, dados: entrada.data });
  }
  return { linhas: linhas.length - 1, registros, erros };
}

/** O chamador deve fornecer um serviço autorizado para o tenant/empresa. Não cria vínculo comercial ou aceite. */
export async function importarCargaCSV(
  caminhoCsv: string,
  tenantId: string,
  empresaId: string,
  servico: ServicoCliente360,
  opcoes: Opcoes = {},
) {
  const plano = prepararCargaCSV(lerArquivo(caminhoCsv), tenantId, empresaId, opcoes);
  const resultado = {
    linhas: plano.linhas,
    novos: 0,
    existentes: 0,
    falhas: plano.erros.length,
    erros: [...plano.erros],
    estado: "validada" as "rejeitada" | "concluida" | "parcial" | "validada",
  };
  if (plano.erros.length) return { ...resultado, estado: "rejeitada" as const };
  for (const r of plano.registros) {
    try {
      const salvo = await servico.identificar(
        tenantId,
        r.dados,
        opcoes.autor ?? "carga_script",
        !opcoes.atualizarExistentes,
      );
      if (salvo.novoCadastro) resultado.novos++;
      else resultado.existentes++;
    } catch {
      resultado.falhas++;
      resultado.erros.push({ linha: r.linha, codigo: "gravacao" });
    }
  }
  resultado.estado = resultado.falhas ? "parcial" : "concluida";
  return resultado;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , arquivo, tenantId, empresaId, ...extras] = process.argv;
  if (!arquivo || arquivo === "--ajuda" || !tenantId || !empresaId || extras.length) {
    console.error(
      "Prévia sem gravação: node --experimental-strip-types importar-carga.ts <arquivo.csv> <tenantId> <empresaId>. Para persistir, use importarCargaCSV com serviço autorizado injetado.",
    );
    process.exitCode = arquivo === "--ajuda" ? 0 : 1;
  } else {
    try {
      const plano = prepararCargaCSV(lerArquivo(arquivo), tenantId, empresaId);
      console.log(
        JSON.stringify({
          modo: "validacao_sem_gravacao",
          linhas: plano.linhas,
          validas: plano.registros.length,
          invalidas: plano.erros.length,
          erros: plano.erros,
        }),
      );
      if (plano.erros.length) process.exitCode = 1;
    } catch {
      console.error("Não foi possível validar a carga. Nenhum dado foi gravado ou exposto.");
      process.exitCode = 1;
    }
  }
}
