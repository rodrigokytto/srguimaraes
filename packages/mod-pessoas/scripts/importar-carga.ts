/**
 * Importação manual (Cargas) de histórico de clientes e compradores
 * para a plataforma Imob_facil.
 *
 * Utiliza o Cliente 360 para ingerir e unificar contatos fornecidos
 * via planilha/CSV pela imobiliária.
 */

import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { ArmazemPessoasMemoria } from "../src/armazem.ts";
import { ServicoCliente360 } from "../src/cliente360.ts";

export async function importarCargaCSV(
  caminhoCsv: string,
  tenantId: string,
  empresaId: string,
  servico: ServicoCliente360,
) {
  // Lendo um CSV simples. (Para usar em produção, use csv-parse)
  const conteudo = readFileSync(caminhoCsv, "utf8");
  const linhas = conteudo
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (linhas.length < 2) throw new Error("CSV vazio ou sem cabeçalhos");

  const cabecalhos = linhas[0].split(",").map((h) => h.trim().toLowerCase());

  let sucesso = 0;
  let falhas = 0;

  for (let i = 1; i < linhas.length; i++) {
    const colunas = linhas[i].split(",").map((c) => c.trim());
    const reg: Record<string, string> = {};
    for (let j = 0; j < cabecalhos.length; j++) {
      reg[cabecalhos[j]] = colunas[j] || "";
    }

    // Exigimos pelo menos o nome
    if (!reg.nome) {
      falhas++;
      continue;
    }

    try {
      const payload = {
        sistema: "carga_historico",
        idExterno: randomUUID(), // Sem ID externo, geramos um provisório
        empresaId,
        empresaTipo: "imobiliaria",
        empresaNome: "Imobiliária",
        nome: reg.nome,
        documento: reg.cpf ? reg.cpf.replace(/\D/g, "") : undefined,
        telefones: reg.telefone ? [reg.telefone.replace(/\D/g, "")] : [],
      };

      // Dispara o evento de identificação e unificação do Cliente360 (Sync via Evento Interno)
      await servico.identificar(tenantId, payload as any, "carga_script");
      sucesso++;
    } catch (e) {
      console.error(`Erro ao importar linha ${i + 1}:`, e);
      falhas++;
    }
  }

  console.log(`Importação concluída. Sucesso: ${sucesso} | Falhas: ${falhas}`);
}

// Para testes ou uso manual via CLI
if (process.argv[1] && process.argv[1].endsWith("importar-carga.ts")) {
  const [, , caminhoCsv, tenantId, empresaId] = process.argv;
  if (!caminhoCsv || !tenantId || !empresaId) {
    console.error("Uso: node --experimental-strip-types importar-carga.ts <csv> <tenantId> <empresaId>");
    process.exit(1);
  }
  const servico = new ServicoCliente360({ armazem: new ArmazemPessoasMemoria() });
  importarCargaCSV(caminhoCsv, tenantId, empresaId, servico).catch(console.error);
}
