import { createHash, randomUUID } from "node:crypto";
import { RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import { hojeCuiaba, somarDias } from "./datas.ts";
import { olhoSchema } from "./receitas.ts";

export const registroLivroSchema = z.object({
  id: z.string().default(() => randomUUID()),
  empresaId: z.string(),
  numeroOrdem: z.number().int().positive(),
  dataEntrada: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  pacienteNome: z.string().trim().min(2),
  pacienteTelefone: z.string().trim().optional(),
  pacienteId: z.string().optional(),
  prescritor: z.object({
    nome: z.string().trim().min(2),
    conselho: z.string().trim().min(2), // Ex: "CRM-MT 4521" ou "CROO-MT 88"
  }),
  olhoDireito: olhoSchema,
  olhoEsquerdo: olhoSchema,
  tipoLente: z.enum(["monofocal", "bifocal", "multifocal"]),
  materialLente: z.string().trim().default("resina_cr39"),
  ordemServicoId: z.string().optional(),
  dataValidadeReceita: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  responsavelTecnico: z.object({
    nome: z.string().trim().min(2),
    registro: z.string().trim().min(2), // Ex: "CRTO-MT 1234"
  }),
  hashSha256: z.string(),
  criadoEm: z.string(),
});
export type RegistroLivroReceita = z.infer<typeof registroLivroSchema>;

export const entradaRegistroLivro = z.object({
  dataEntrada: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  pacienteNome: z.string().trim().min(2),
  pacienteTelefone: z.string().trim().optional(),
  pacienteId: z.string().optional(),
  prescritor: z.object({
    nome: z.string().trim().min(2),
    conselho: z.string().trim().min(2),
  }),
  olhoDireito: olhoSchema,
  olhoEsquerdo: olhoSchema,
  tipoLente: z.enum(["monofocal", "bifocal", "multifocal"]),
  materialLente: z.string().trim().optional().default("resina_cr39"),
  ordemServicoId: z.string().optional(),
  dataValidadeReceita: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  responsavelTecnico: z.object({
    nome: z.string().trim().min(2),
    registro: z.string().trim().min(2),
  }),
});
export type EntradaRegistroLivro = z.input<typeof entradaRegistroLivro>;

export interface AlertaReceitaVencimento {
  registroId: string;
  numeroOrdem: number;
  pacienteNome: string;
  pacienteTelefone?: string;
  dataValidade: string;
  diasParaVencer: number;
  status: "vencida" | "vence_em_30_dias" | "vence_em_60_dias" | "regular";
}

// biome-ignore lint/complexity/noStaticOnlyClass: serviço com repositório estático
export class ServicoLivroReceitas {
  private static repo: RepositorioRegistros = new RegistrosMemoria();

  static configurar(repositorio: RepositorioRegistros | null) {
    if (repositorio) {
      ServicoLivroReceitas.repo = repositorio;
    }
  }

  static calcularHashRegistro(dados: Omit<RegistroLivroReceita, "id" | "hashSha256" | "criadoEm">): string {
    const raw = JSON.stringify({
      empresaId: dados.empresaId,
      numeroOrdem: dados.numeroOrdem,
      dataEntrada: dados.dataEntrada,
      paciente: dados.pacienteNome,
      prescritor: dados.prescritor,
      od: dados.olhoDireito,
      oe: dados.olhoEsquerdo,
      tipoLente: dados.tipoLente,
      responsavelTecnico: dados.responsavelTecnico,
    });
    return createHash("sha256").update(raw).digest("hex");
  }

  static async registrarReceita(
    tenantId: string,
    empresaId: string,
    entrada: EntradaRegistroLivro,
  ): Promise<RegistroLivroReceita> {
    const dados = entradaRegistroLivro.parse(entrada);
    const existentes = await ServicoLivroReceitas.listar(tenantId, empresaId);
    const numeroOrdem = existentes.length + 1;
    const agora = new Date().toISOString();
    const id = randomUUID();

    // Validade padrão: 1 ano após data de entrada se não especificada
    const validade = dados.dataValidadeReceita || somarDias(dados.dataEntrada, 365);

    const baseDados = {
      empresaId,
      numeroOrdem,
      dataEntrada: dados.dataEntrada,
      pacienteNome: dados.pacienteNome,
      pacienteTelefone: dados.pacienteTelefone,
      pacienteId: dados.pacienteId,
      prescritor: dados.prescritor,
      olhoDireito: dados.olhoDireito,
      olhoEsquerdo: dados.olhoEsquerdo,
      tipoLente: dados.tipoLente,
      materialLente: dados.materialLente,
      ordemServicoId: dados.ordemServicoId,
      dataValidadeReceita: validade,
      responsavelTecnico: dados.responsavelTecnico,
    };

    const hashSha256 = ServicoLivroReceitas.calcularHashRegistro(baseDados);

    const registro: RegistroLivroReceita = {
      ...baseDados,
      id,
      hashSha256,
      criadoEm: agora,
    };

    await ServicoLivroReceitas.repo.transacao(tenantId, async (tx) => {
      await tx.salvar("otica_livro_receitas", registro.id, null, registro);
    });

    return registro;
  }

  static async listar(
    tenantId: string,
    empresaId: string,
    filtros?: { dataInicio?: string; dataFim?: string; paciente?: string },
  ): Promise<RegistroLivroReceita[]> {
    const lista = await ServicoLivroReceitas.repo.transacao(tenantId, async (tx) =>
      tx.listar<RegistroLivroReceita>("otica_livro_receitas"),
    );

    let filtrados = lista.filter((r) => r.empresaId === empresaId);

    if (filtros?.dataInicio) {
      filtrados = filtrados.filter((r) => r.dataEntrada >= filtros.dataInicio!);
    }
    if (filtros?.dataFim) {
      filtrados = filtrados.filter((r) => r.dataEntrada <= filtros.dataFim!);
    }
    if (filtros?.paciente) {
      const termo = filtros.paciente.toLowerCase();
      filtrados = filtrados.filter((r) => r.pacienteNome.toLowerCase().includes(termo));
    }

    return filtrados.sort((a, b) => a.numeroOrdem - b.numeroOrdem);
  }

  static async relatorioAlertasVencimento(
    tenantId: string,
    empresaId: string,
    dataReferencia?: string,
  ): Promise<AlertaReceitaVencimento[]> {
    const hoje = dataReferencia || hojeCuiaba(new Date());
    const lista = await ServicoLivroReceitas.listar(tenantId, empresaId);

    const alertas: AlertaReceitaVencimento[] = [];
    const hojeMs = new Date(`${hoje}T00:00:00Z`).getTime();

    for (const r of lista) {
      const valMs = new Date(`${r.dataValidadeReceita}T00:00:00Z`).getTime();
      const diffDias = Math.floor((valMs - hojeMs) / (1000 * 60 * 60 * 24));

      let status: AlertaReceitaVencimento["status"] = "regular";
      if (diffDias < 0) {
        status = "vencida";
      } else if (diffDias <= 30) {
        status = "vence_em_30_dias";
      } else if (diffDias <= 60) {
        status = "vence_em_60_dias";
      }

      alertas.push({
        registroId: r.id,
        numeroOrdem: r.numeroOrdem,
        pacienteNome: r.pacienteNome,
        pacienteTelefone: r.pacienteTelefone,
        dataValidade: r.dataValidadeReceita,
        diasParaVencer: diffDias,
        status,
      });
    }

    return alertas.sort((a, b) => a.diasParaVencer - b.diasParaVencer);
  }
}
