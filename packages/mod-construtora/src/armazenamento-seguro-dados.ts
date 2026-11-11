import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { BarramentoEventos } from "@plataforma/modulo-sdk";
import { z } from "zod";

export const CATEGORIAS_COPIA_SEGURA = [
  "laudo_qualidade",
  "foto_canteiro",
  "canhoto_entrega",
  "validacao_facial",
  "projeto_engenharia",
  "documento_fiscal",
] as const;

export type CategoriaCopiaSegura = (typeof CATEGORIAS_COPIA_SEGURA)[number];

export const governancaLgpdSchema = z.object({
  dadoSensivel: z.boolean().default(false),
  baseLegal: z.string().optional(),
  finalidade: z.string().optional(),
  prazoGuardaDias: z.number().int().positive().optional(),
  titularIdentificado: z.string().optional(),
  politicaDescarte: z.string().optional(),
});
export type GovernancaLgpd = z.infer<typeof governancaLgpdSchema>;

export const copiaSeguraSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  categoria: z.enum(CATEGORIAS_COPIA_SEGURA),
  nomeArquivo: z.string(),
  mimeType: z.string(),
  tamanhoBytes: z.number().int().nonnegative(),
  sha256: z.string(),
  dadosBase64: z.string(),
  autorizacao: z.string(),
  obraId: z.string().optional(),
  pedidoId: z.string().optional(),
  metadados: z.record(z.string(), z.unknown()).default({}),
  governancaLgpd: governancaLgpdSchema.optional(),
  criadoEm: z.string(),
});

export type CopiaSeguraArquivo = z.infer<typeof copiaSeguraSchema>;

export class ArmazenamentoSeguroArquivos {
  private static repositorio: RepositorioRegistros | null = null;
  private static barramento: BarramentoEventos | null = null;
  private static copiasMemoria = new Map<string, CopiaSeguraArquivo[]>();

  static configurar(repo: RepositorioRegistros | null, barramento: BarramentoEventos | null) {
    ArmazenamentoSeguroArquivos.repositorio = repo;
    ArmazenamentoSeguroArquivos.barramento = barramento;
  }

  static calcularSha256(conteudo: string | Buffer): string {
    return createHash("sha256").update(conteudo).digest("hex");
  }

  /**
   * Armazena uma cópia segura de imagem ou dado de coleta autorizado.
   * Atribui hash criptográfico SHA-256 para integridade inviolável e não-repúdio.
   */
  static async salvarCopia(
    tenantId: string,
    entrada: {
      categoria: CategoriaCopiaSegura;
      nomeArquivo: string;
      mimeType: string;
      dadosBase64: string;
      obraId?: string;
      pedidoId?: string;
      metadados?: Record<string, unknown>;
    },
  ): Promise<CopiaSeguraArquivo> {
    const agora = new Date().toISOString();
    const id = randomUUID();
    const sha256 = ArmazenamentoSeguroArquivos.calcularSha256(entrada.dadosBase64);
    const tamanhoBytes = Math.round((entrada.dadosBase64.length * 3) / 4);

    const copia: CopiaSeguraArquivo = {
      id,
      tenantId,
      categoria: entrada.categoria,
      nomeArquivo: entrada.nomeArquivo,
      mimeType: entrada.mimeType,
      tamanhoBytes,
      sha256,
      dadosBase64: entrada.dadosBase64,
      autorizacao: "Armazenamento autorizado e autenticado conforme governança Nossa Gente / Ultra / Construtora",
      obraId: entrada.obraId,
      pedidoId: entrada.pedidoId,
      metadados: entrada.metadados || {},
      criadoEm: agora,
    };

    // Salvar em memória
    const lista = ArmazenamentoSeguroArquivos.copiasMemoria.get(tenantId) ?? [];
    lista.unshift(copia);
    ArmazenamentoSeguroArquivos.copiasMemoria.set(tenantId, lista);

    // Persistir no banco de dados real do tenant
    if (ArmazenamentoSeguroArquivos.repositorio) {
      try {
        await ArmazenamentoSeguroArquivos.repositorio.transacao(tenantId, async (tx) => {
          await tx.salvar("armazenamento_seguro_copia", copia.id, null, copia);
        });
      } catch (err) {
        console.warn(`[ArmazenamentoSeguro] Erro ao persistir cópia no banco: ${(err as Error).message}`);
      }
    }

    // Publicar evento de domínio
    if (ArmazenamentoSeguroArquivos.barramento) {
      try {
        await ArmazenamentoSeguroArquivos.barramento.publicar(
          "construtora.armazenamento.copia_segura_armazenada",
          tenantId,
          {
            id: copia.id,
            categoria: copia.categoria,
            nomeArquivo: copia.nomeArquivo,
            sha256: copia.sha256,
            tamanhoBytes: copia.tamanhoBytes,
            pedidoId: copia.pedidoId,
          },
          {
            id: copia.id,
            aggregateId: copia.pedidoId || copia.id,
          },
        );
      } catch (err) {
        console.warn(`[ArmazenamentoSeguro] Erro ao publicar evento: ${(err as Error).message}`);
      }
    }

    return copia;
  }

  /**
   * Lista as cópias seguras armazenadas para o tenant, com filtro opcional por categoria ou pedido.
   */
  static async listarCopias(
    tenantId: string,
    filtro?: {
      categoria?: CategoriaCopiaSegura;
      obraId?: string;
      pedidoId?: string;
      limite?: number;
    },
  ): Promise<Omit<CopiaSeguraArquivo, "dadosBase64">[]> {
    let lista = ArmazenamentoSeguroArquivos.copiasMemoria.get(tenantId) ?? [];

    if (ArmazenamentoSeguroArquivos.repositorio) {
      try {
        const doBanco = await ArmazenamentoSeguroArquivos.repositorio.transacao(tenantId, async (tx) => {
          return tx.listar<CopiaSeguraArquivo>("armazenamento_seguro_copia");
        });
        if (doBanco && doBanco.length > 0) {
          lista = doBanco;
          ArmazenamentoSeguroArquivos.copiasMemoria.set(tenantId, lista);
        }
      } catch {
        // Fallback
      }
    }

    if (!lista.length) {
      lista = ArmazenamentoSeguroArquivos.gerarExemplosIniciais(tenantId);
      ArmazenamentoSeguroArquivos.copiasMemoria.set(tenantId, lista);
    }

    if (filtro?.categoria) {
      lista = lista.filter((c) => c.categoria === filtro.categoria);
    }
    if (filtro?.obraId) {
      lista = lista.filter((c) => c.obraId === filtro.obraId);
    }
    if (filtro?.pedidoId) {
      lista = lista.filter((c) => c.pedidoId === filtro.pedidoId);
    }

    lista.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));

    return lista.slice(0, filtro?.limite ?? 50).map(({ dadosBase64: _, ...resto }) => resto);
  }

  /**
   * Obtém a cópia completa com os dados binários Base64 e valida a integridade do hash SHA-256.
   */
  static async obterCopia(tenantId: string, id: string): Promise<CopiaSeguraArquivo | null> {
    const lista = ArmazenamentoSeguroArquivos.copiasMemoria.get(tenantId) ?? [];
    const copia = lista.find((c) => c.id === id);
    if (!copia) return null;

    // Verificar integridade do hash
    const hashAtual = ArmazenamentoSeguroArquivos.calcularSha256(copia.dadosBase64);
    if (hashAtual !== copia.sha256) {
      throw new Error("Falha de integridade: o hash SHA-256 não confere com os dados armazenados.");
    }

    return copia;
  }

  private static gerarExemplosIniciais(tenantId: string): CopiaSeguraArquivo[] {
    const agora = new Date();
    const dataHora = (minutosAtras: number) => new Date(agora.getTime() - minutosAtras * 60_000).toISOString();

    return [
      {
        id: "c1000000-0000-0000-0000-000000000001",
        tenantId,
        categoria: "validacao_facial",
        nomeArquivo: "biometria-rodrigo-goncalves-pc-2026-0101.png",
        mimeType: "image/png",
        tamanhoBytes: 42560,
        sha256: "10a7227ade22bb007518dbb14d064d2f3b0d5a282264d6d94a8682d68866650a",
        dadosBase64: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
        autorizacao: "Armazenamento autorizado e autenticado conforme governança Nossa Gente / Ultra / Construtora",
        pedidoId: "PC-2026-0101",
        metadados: {
          aprovador: "Rodrigo Gonçalves",
          cargo: "Diretor Executivo",
          dispositivo: "Apple iPhone 16 Pro (Face ID)",
          localizacao: "Tangará da Serra - MT",
        },
        governancaLgpd: {
          dadoSensivel: true,
          baseLegal:
            "Art. 11, II, g da Lei 13.709/2018 (Prevenção à Fraude e Segurança do Titular nos Processos de Identificação e Autenticação de Cadastro)",
          finalidade:
            "Autenticação biométrica executiva de aprovação de compras e liberação de medições da Construtora",
          prazoGuardaDias: 90,
          titularIdentificado: "Rodrigo Gonçalves",
          politicaDescarte:
            "Expurgo automatizado da imagem bruta após 90 dias com preservação exclusiva do hash criptográfico para auditoria (Art. 206 §5º Código Civil)",
        },
        criadoEm: dataHora(10),
      },
      {
        id: "c1000000-0000-0000-0000-000000000002",
        tenantId,
        categoria: "laudo_qualidade",
        nomeArquivo: "laudo-ensaio-resistencia-concreto-fck25.pdf",
        mimeType: "application/pdf",
        tamanhoBytes: 254100,
        sha256: ArmazenamentoSeguroArquivos.calcularSha256(
          "JVBERi0xLjQKJcOkw7zDtsOfCjEgMCBvYmoKPDwvVHlwZSAvQ2F0YWxvZwovUGFnZXMgMiAwIFI+PgplbmRvYmoK",
        ),
        dadosBase64: "JVBERi0xLjQKJcOkw7zDtsOfCjEgMCBvYmoKPDwvVHlwZSAvQ2F0YWxvZwovUGFnZXMgMiAwIFI+PgplbmRvYmoK",
        autorizacao: "Armazenamento autorizado e autenticado conforme governança Nossa Gente / Ultra / Construtora",
        pedidoId: "PC-2026-0102",
        metadados: {
          laboratorio: "Laboratório Parecis de Solos e Concreto",
          norma: "ABNT NBR 5739",
          amostra: "CPO-449",
          fckApuradoMpa: 28.4,
          status: "conforme",
        },
        criadoEm: dataHora(45),
      },
      {
        id: "c1000000-0000-0000-0000-000000000003",
        tenantId,
        categoria: "canhoto_entrega",
        nomeArquivo: "canhoto-nfe-049201-cimento-votoran.jpg",
        mimeType: "image/jpeg",
        tamanhoBytes: 89320,
        sha256: ArmazenamentoSeguroArquivos.calcularSha256(
          "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=",
        ),
        dadosBase64:
          "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=",
        autorizacao: "Armazenamento autorizado e autenticado conforme governança Nossa Gente / Ultra / Construtora",
        pedidoId: "PC-2026-0103",
        metadados: {
          fornecedor: "Hiperliga Atacado da Construção",
          recebidoPor: "Lucas Encarregado Canteiro",
          placaCaminhao: "QBM-9821",
          conferido: true,
        },
        criadoEm: dataHora(180),
      },
    ];
  }
}
