import { execSync } from "node:child_process";
import { existsSync, unlinkSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("Auditoria de Proteção de Dados LGPD - scripts/verificar-dados-pessoais.mjs", () => {
  const raizProjeto = resolve(__dirname, "../../..");
  const scriptVarredura = resolve(raizProjeto, "scripts/verificar-dados-pessoais.mjs");
  const arquivoTemporarioViolacao = resolve(__dirname, "temp-violacao-lgpd.ts");

  it("detecta falha (exit code 1) quando existe arquivo com telefone pessoal real fora da faixa de teste", () => {
    // 1. Criar arquivo temporário com telefone fora da faixa de teste deliberado
    const prefixo = ["+", "55", " (65) "].join("");
    const numeroReal = ["999", "88-", "7766"].join("");
    const conteudoViolacao = `
      export const clienteExemplo = {
        nome: "Pessoa Com Telefone Real",
        telefone: "${prefixo}${numeroReal}",
      };
    `;
    writeFileSync(arquivoTemporarioViolacao, conteudoViolacao, "utf-8");

    try {
      // 2. Executar o script apontando para o diretório deste pacote
      let falhou = false;
      try {
        execSync(`node "${scriptVarredura}" --strict packages/mod-ia/src`, {
          cwd: raizProjeto,
          stdio: "pipe",
        });
      } catch (err: any) {
        falhou = true;
        const stderr = err.stderr ? err.stderr.toString() : "";
        const stdout = err.stdout ? err.stdout.toString() : "";
        const saidaCompleta = `${stdout}\n${stderr}`;

        expect(saidaCompleta).toContain("violação(ões) de dados pessoais");
        expect(saidaCompleta).toContain("fora da faixa de teste autorizada");
        expect(err.status).toBe(1);
      }

      expect(falhou).toBe(true);
    } finally {
      // 3. Garantir limpeza do arquivo temporário mesmo se o teste falhar
      if (existsSync(arquivoTemporarioViolacao)) {
        unlinkSync(arquivoTemporarioViolacao);
      }
    }
  });

  it("passa com sucesso (exit code 0) quando o repositório só possui dados de teste autorizados", () => {
    if (existsSync(arquivoTemporarioViolacao)) {
      unlinkSync(arquivoTemporarioViolacao);
    }

    const resultado = execSync(`node "${scriptVarredura}" --strict packages/mod-ia/src`, {
      cwd: raizProjeto,
      encoding: "utf-8",
    });

    expect(resultado).toContain("0 violações de dados pessoais");
    expect(resultado).toContain("faixa de teste");
  });
});
