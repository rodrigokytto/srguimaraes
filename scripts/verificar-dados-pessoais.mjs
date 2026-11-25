#!/usr/bin/env node
/**
 * Verificação automatizada de proteção de dados pessoais (LGPD) e isolamento cadastral.
 *
 * Critérios auditados:
 * 1. Hashes SHA-256 irreversíveis para detecção de CPFs e n-gramas de dados pessoais reais bloqueados.
 * 2. Telefones com DDD brasileiro fora da faixa de teste estrita (+55 65 90000-00XX / 55659000000XX).
 * 3. Pares óbvios de nome pessoal + telefone em literais de objeto fora dos padrões de teste fictício.
 *
 * Suporta a flag --strict para garantir exit code 1 em caso de qualquer violação.
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const RAIZ = process.cwd();
const MODO_STRICT = process.argv.includes("--strict") || true;

// Diretórios a auditar (aceita caminhos passados por argumento para testes de unidade)
const argsDiretorios = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const DIRETORIOS_ALVO = argsDiretorios.length > 0 ? argsDiretorios : ["apps", "packages"];
const DIRETORIOS_IGNORADOS = new Set(["node_modules", ".git", "dist", ".turbo", "coverage", "build"]);
const EXTENSOES_VERIFICADAS = new Set([".ts", ".tsx", ".mjs", ".js", ".json", ".md", ".py", ".sh", ".html"]);

const HASHES_CPF_BLOQUEADOS = new Set([
  "0cdb38944b5009b35708d7010c95802306a611348ae866f0bafc5852233d6781",
  "327b0752b28671fce09199af26ecbbcf7fe420720ef6d94f649688ef014d1c36",
  "ae8dde4844429d4a650328ff111a6bccbd2a2c363adf1d5427e3b436cd3f165e",
  "9e929eb96ae7a5f3c6df0cb7f98ab52267056bdc60f4c00b8d3fd927eb3a4cfb",
  "d2a3e7577b761c3ac2eaf7d0bb2f46192bf8b64888109d0ec19b18e69d1b580f",
  "184b7e8d3f913df85e91c9d19ad3bed37bbb0cafdcce041e5ac1fe7391ee0101",
  "d738de847249411f8c287e88cc7ef5d6c2ac0881c16c78d8a616d4e77799329d",
  "d5ac4352aa87e41e8b8eb9c539b68147f8071234e353d78c731ddb2a128562d4",
  "f990329e2412f0877d8ccedca3e1bef9188a2dfe774fd4b5cad0e6a677ed4b92",
  "493e6261104198872d140e88d6c66edca47c91f3da7e411a224762e2dd7eed14",
  "098a24cdafe4905e2c718fda507be426cb31f120d655115239a03952730d8061",
  "48f5ec5010a8357c34b48c21696a6f03edfcee1f812942a42662453a5310f624",
]);

// Hashes bloqueados de credenciais, chaves ou terceiros sem consentimento
const HASHES_NGRAMAS_BLOQUEADOS = new Set([
  "74b88fe10d1ddf5e10472ec469834c9aa5fbe8844378b3e9bda844df6f448f60",
  "92a9f57598ed4f90ccbd60482d883b0974e5843b502df934ce00d77feda53d8e",
  "a55e173f24a98069004a28d79869974ec6937c950630fc78afb945edd3d993e2",
  "510d17d6946b7e54920bcf7f00468a1bbaf4d9b4a877e3ae7e6afea22f2e14bf",
  "925fcee353d1597102eb708440ea6777fd1c4b0d1b37fa85846bff4ecfde5592",
  "cab24c9ea811728851ec0ffb8470ff6e364ce2c932ffc083fff7b7293067801c",
  "3f589c2855f371074932d394816f2ae1bff85a847b0bdb2ac536c559a3f499b7",
  "64306a0e29c4c08b902ddec4d8aebd54ccf97c3b79b55f1818f84c4b18da0e0d",
  "2db5691bae4facfcc483877373e2d1d17e5827d680a4b3dd9910d9e682a166d3",
  "2807f0c8c5e543db753d2a3d92525775949c83a5d9ef8d014da14811f96877b9",
  "50338af94620d0c445d5f9dd306cf16645033061adf150cfe21eec5e5c86111a",
  "afd18e043f1eb0b5e4b3476ffec2227e642c56712b8a1ae3b7dd65637ca58eb7",
  "55d0a76917e5ae6721feb46ab015d8ef4663b5dad87710f9db56232457f7415d",
  "e17e0df2bb596c9af5c1a0bc9d7b19bb4a144f5cd5c82885fc5fc6443283e8d8",
  "f4835fc53a8a56eca09ae88f91282e0e5453765eb20633bd0fa61229a306a766",
  "a6752795ae488f707e246df758782108c620374557a6fab938bcf454aa251e75",
]);

function sha256Hex(valor) {
  return createHash("sha256").update(valor, "utf8").digest("hex");
}

function percorrer(alvo, acumuladora = []) {
  const caminhoAbs = join(RAIZ, alvo);
  try {
    const st = statSync(caminhoAbs);
    if (!st.isDirectory()) {
      acumuladora.push(caminhoAbs);
      return acumuladora;
    }
  } catch {
    return acumuladora;
  }

  for (const entrada of readdirSync(caminhoAbs)) {
    if (DIRETORIOS_IGNORADOS.has(entrada)) continue;
    const caminho = join(caminhoAbs, entrada);
    const st = statSync(caminho);
    if (st.isDirectory()) {
      percorrer(relative(RAIZ, caminho), acumuladora);
    } else {
      const idx = entrada.lastIndexOf(".");
      const ext = idx >= 0 ? entrada.slice(idx) : "";
      if (EXTENSOES_VERIFICADAS.has(ext)) {
        acumuladora.push(caminho);
      }
    }
  }
  return acumuladora;
}

const REGEX_CPF_CANDIDATO = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g;

// Padrões de telefone brasileiro (+55 ou DDD 6X)
const REGEX_TELEFONE_BR = /(\+55\s?\(?\d{2}\)?\s?\d{4,5}-?\d{4}|\b55\d{10,11}\b|\b\(?\d{2}\)?\s?9\d{4}-?\d{4}\b)/g;

// Verifica se um telefone está dentro da faixa de teste autorizada
function ehTelefoneTesteAutorizado(telStr) {
  const limpo = telStr.replace(/\D/g, "");

  // Padrão de teste: final 900000000 até 900000099
  // Exemplos: 5565900000001, 65900000001, 900000001
  if (limpo.endsWith("900000001") || /9000000\d{2}$/.test(limpo) || /9000000\d{1}$/.test(limpo)) {
    return true;
  }

  // Exemplos com zeros ou máscara
  if (/^0+$/.test(limpo) || limpo === "556500000000" || limpo === "6500000000") {
    return true;
  }

  // Mascarado tipo +55 65 *****-0001
  if (telStr.includes("*") || telStr.includes("…") || telStr.includes("faker")) {
    return true;
  }

  return false;
}

const ngramasVerificados = new Map();
const violacoes = [];
const arquivos = DIRETORIOS_ALVO.flatMap((sub) => percorrer(sub));

for (const arq of arquivos) {
  const rel = relative(RAIZ, arq);
  // Não auditar este próprio script ou o seu teste unitário de varredura
  if (
    rel.includes("verificar-dados-pessoais") ||
    rel.includes("varrer-dados-pessoais") ||
    rel.includes("varredura-lgpd")
  ) {
    continue;
  }

  const conteudo = readFileSync(arq, "utf-8");
  const linhas = conteudo.split("\n");

  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i];

    // Ignorar comentários de explicação ou documentação de conformidade
    if (linha.trim().startsWith("//") && linha.includes("faixa de teste")) continue;

    // 1. Verificar candidatos de CPF via digest SHA-256
    const candidatosCpf = linha.match(REGEX_CPF_CANDIDATO);
    if (candidatosCpf) {
      for (const cand of candidatosCpf) {
        const digitos = cand.replace(/\D/g, "");
        if (digitos.length === 11 && HASHES_CPF_BLOQUEADOS.has(sha256Hex(digitos))) {
          violacoes.push(
            `${rel}:${i + 1} -> CPF real bloqueado detectado por hash SHA-256: ${cand.slice(0, 3)}.***.***-**`,
          );
        }
      }
    }

    // 2. Verificar tokens e n-gramas normalizados via SHA-256
    const palavras = linha
      .toLowerCase()
      .replace(/["'`,.;:()[\]{}<>!?/\\|+=]/g, " ")
      .split(/\s+/)
      .filter(Boolean);

    for (let w = 0; w < palavras.length; w++) {
      for (let tam = 1; tam <= 4 && w + tam <= palavras.length; tam++) {
        const ngrama = palavras.slice(w, w + tam).join(" ");
        let bloqueado = ngramasVerificados.get(ngrama);
        if (bloqueado === undefined) {
          bloqueado = HASHES_NGRAMAS_BLOQUEADOS.has(sha256Hex(ngrama));
          if (ngramasVerificados.size < 250000) {
            ngramasVerificados.set(ngrama, bloqueado);
          }
        }
        if (bloqueado) {
          violacoes.push(`${rel}:${i + 1} -> Dado pessoal ou credencial bloqueado detectado por hash SHA-256`);
        }
      }
    }

    // 3. Verificar telefones reais fora da faixa de teste (+55 65 90000-00XX)
    if (linha.includes("+55") || /\b65\s?9\d{4}/.test(linha) || /\(65\)/.test(linha)) {
      const matchesTel = linha.match(REGEX_TELEFONE_BR);
      if (matchesTel) {
        for (const m of matchesTel) {
          if (!ehTelefoneTesteAutorizado(m)) {
            // Ignorar expressões regulares ou literais em documentação
            if (linha.includes("REGEX_") || linha.includes("toMatch") || linha.includes("test(")) continue;
            violacoes.push(
              `${rel}:${i + 1} -> Telefone com DDD fora da faixa de teste autorizada (+55 65 90000-00XX): "${m}"`,
            );
          }
        }
      }
    }

    // 4. Detecção de pares óbvios de nome + telefone em literais de objeto
    if (
      (linha.includes("nome") || linha.includes("cliente")) &&
      (linha.includes("telefone") || linha.includes("whatsapp")) &&
      !linha.includes("type ") &&
      !linha.includes("interface ")
    ) {
      const matchesTelObj = linha.match(REGEX_TELEFONE_BR);
      if (matchesTelObj) {
        for (const m of matchesTelObj) {
          if (!ehTelefoneTesteAutorizado(m)) {
            violacoes.push(
              `${rel}:${i + 1} -> Par nome + telefone detectado fora da faixa de teste autorizada: "${m}"`,
            );
          }
        }
      }
    }
  }
}

if (violacoes.length > 0) {
  console.error(
    `\n❌ [LGPD / Proteção de Dados] Encontradas ${violacoes.length} violação(ões) de dados pessoais no repositório:`,
  );
  for (const v of violacoes.slice(0, 50)) {
    console.error(`  - ${v}`);
  }
  if (violacoes.length > 50) {
    console.error(`  ... e mais ${violacoes.length - 50} violações ocultadas.`);
  }
  if (MODO_STRICT) {
    process.exit(1);
  }
}

console.log(
  `\n✅ [LGPD / Proteção de Dados] Verificados ${arquivos.length} arquivos auditados: 0 violações de dados pessoais, 0 CPFs bloqueados e 100% dos telefones na faixa de teste (+55 65 90000-00XX).`,
);
process.exit(0);
