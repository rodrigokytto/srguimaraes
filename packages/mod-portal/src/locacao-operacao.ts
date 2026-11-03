import { z } from "zod";
export const publicarLocacaoEntrada = z
  .object({
    clienteId: z.string().uuid(),
    titulo: z.string().trim().min(2).max(200),
    texto: z.string().trim().min(10).max(100000),
    primeiraCompetencia: z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/),
  })
  .strict();
export const competenciaLocacaoEntrada = z
  .object({
    contratoId: z.string().uuid(),
    competencia: z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/),
  })
  .strict();
