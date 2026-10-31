/**
 * Carga do vínculo empregatício (RH) na mesa de crédito, a partir de um JSONL:
 *   { empresaId, sistema, idExterno, vinculo: { empregador, cargo, admissao, situacao, salarioMensalCentavos,
 *     estadoCivil, grauInstrucao, cnh: { numero, categoria, emissao, validade } } }
 *
 * A pessoa é achada no Cliente 360 pelo cadastro de origem (empresa + sistema + id externo), que precisa ter sido
 * importado antes. O vínculo vai para credito.registro e só sai por consulta com consentimento `analise_credito`.
 * O resumo traz só contagens, motivos e números de linha.
 */
import type { RepositorioRegistros } from "@plataforma/db";
import { entradaVinculo, salvarVinculo } from "@plataforma/mod-credito";
import type { ServicoCliente360 } from "@plataforma/mod-pessoas";
import { z } from "zod";

const LINHAS_POR_MOTIVO = 20;

const linhaVinculo = z
  .object({
    empresaId: z.string().uuid(),
    sistema: z.string().trim().min(1).max(40),
    idExterno: z.string().trim().min(1).max(120),
    vinculo: entradaVinculo.omit({ pessoaId: true, origem: true }),
  })
  .strict();

export interface ResumoVinculos {
  linhas: number;
  gravados: number;
  semPessoa: number;
  rejeitados: Record<string, { quantidade: number; linhas: number[] }>;
}

function ler(texto: string): { ok: true; valor: z.infer<typeof linhaVinculo> } | { ok: false; motivo: string } {
  let bruto: unknown;
  try {
    bruto = JSON.parse(texto);
  } catch {
    return { ok: false, motivo: "json_invalido" };
  }
  const r = linhaVinculo.safeParse(bruto);
  if (r.success) return { ok: true, valor: r.data };
  const p = r.error.issues[0];
  const chaves = p && "keys" in p && Array.isArray(p.keys) ? p.keys.join(",") : "";
  return { ok: false, motivo: `campo_invalido:${chaves || p?.path.join(".") || "desconhecido"}` };
}

export async function importarVinculos(opcoes: {
  pessoas: Pick<ServicoCliente360, "pessoaDaFonte">;
  credito: RepositorioRegistros;
  tenantId: string;
  linhas: Iterable<string> | AsyncIterable<string>;
  modo: "simular" | "gravar";
  aoProgredir?: (r: ResumoVinculos) => void;
}): Promise<ResumoVinculos> {
  const { pessoas, credito, tenantId, linhas, modo, aoProgredir } = opcoes;
  const resumo: ResumoVinculos = { linhas: 0, gravados: 0, semPessoa: 0, rejeitados: {} };
  let numero = 0;
  const rejeitar = (motivo: string) => {
    const r = resumo.rejeitados[motivo] ?? { quantidade: 0, linhas: [] };
    resumo.rejeitados[motivo] = r;
    r.quantidade++;
    if (r.linhas.length < LINHAS_POR_MOTIVO) r.linhas.push(numero);
  };

  for await (const texto of linhas) {
    numero++;
    if (!texto.trim()) continue;
    resumo.linhas++;
    const lida = ler(texto);
    if (!lida.ok) {
      rejeitar(lida.motivo);
      continue;
    }
    const { empresaId, sistema, idExterno, vinculo } = lida.valor;
    const pessoaId = await pessoas.pessoaDaFonte(tenantId, empresaId, sistema, idExterno);
    if (!pessoaId) {
      resumo.semPessoa++;
      continue;
    }
    const completo = entradaVinculo.parse({ ...vinculo, pessoaId, origem: { sistema, idExterno } });
    if (modo === "gravar") await salvarVinculo(credito, tenantId, completo);
    resumo.gravados++;
    if (aoProgredir && resumo.linhas % 500 === 0) aoProgredir(resumo);
  }
  return resumo;
}
